import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import StatusBadge from '../components/ui/StatusBadge';
import DataTable from '../components/DataTable';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { SearchInput } from '../components/ui/Misc';
import { Input, Select } from '../components/ui/FormFields';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, humanize } from '../lib/format';

const emptyForm = () => ({
  name: '',
  email: '',
  password: '',
  roleId: '',
  phone: '',
  designation: '',
  status: 'active',
});

export default function Users() {
  const { hasPermission, user: currentUser } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roles, setRoles] = useState([]);
  const [selected, setSelected] = useState([]);

  const [modal, setModal] = useState({ open: false, record: null });
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [confirm, setConfirm] = useState({ open: false, ids: [] });
  const [deleting, setDeleting] = useState(false);

  const canCreate = hasPermission('users:create');
  const canUpdate = hasPermission('users:update');
  const canDelete = hasPermission('users:delete');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (debouncedSearch) params.q = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/users', { params });
      setRows(data.data || []);
      setMeta(data.meta || null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    api.get('/roles').then(({ data }) => setRoles(data.data || [])).catch(() => {});
  }, []);

  const openCreate = () => {
    setServerError('');
    const adminRole = roles.find((r) => r.name === 'Admin') || roles.find((r) => r.name === 'Owner');
    setForm({ ...emptyForm(), roleId: adminRole?._id || '' });
    setModal({ open: true, record: null });
  };

  const openEdit = (record) => {
    setServerError('');
    setForm({
      name: record.name || '',
      email: record.email || '',
      password: '',
      roleId: record.roleId?._id || record.roleId || '',
      phone: record.phone || '',
      designation: record.designation || '',
      status: record.status || 'active',
    });
    setModal({ open: true, record });
  };

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setServerError('');
    const payload = {
      name: form.name,
      email: form.email,
      roleId: form.roleId || undefined,
      phone: form.phone || undefined,
      designation: form.designation || undefined,
      status: form.status,
    };
    if (form.password) payload.password = form.password;
    try {
      if (modal.record) {
        await api.put(`/users/${modal.record._id}`, payload);
        toast.success('User updated');
      } else {
        if (!form.password) {
          setServerError('A password is required for new users.');
          setSubmitting(false);
          return;
        }
        await api.post('/users', payload);
        toast.success('User created');
      }
      setModal({ open: false, record: null });
      fetchList();
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      if (confirm.ids.length === 1) {
        await api.delete(`/users/${confirm.ids[0]}`);
        toast.success('User deleted');
      } else {
        const { data } = await api.post('/users/bulk-delete', { ids: confirm.ids });
        toast.success(`${data?.data?.deleted ?? confirm.ids.length} users deleted`);
      }
      setConfirm({ open: false, ids: [] });
      setSelected([]);
      fetchList();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (row) => (
        <div>
          <p className="text-[13px] font-medium text-ink">{row.name}</p>
          <p className="text-[11px] text-muted">{row.email}</p>
        </div>
      ),
      exportValue: (row) => `${row.name} <${row.email}>`,
    },
    { key: 'designation', label: 'Designation', render: (row) => row.designation || 'â€”' },
    { key: 'roleId', label: 'Role', render: (row) => row.roleId?.name || 'â€”', exportValue: (row) => row.roleId?.name || '' },
    { key: 'phone', label: 'Phone', render: (row) => row.phone || 'â€”' },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'createdAt', label: 'Joined', render: (row) => formatDate(row.createdAt) },
  ];

  const rowActions = (row) => {
    const actions = [];
    if (canUpdate) {
      actions.push({ label: 'Edit user', icon: Pencil, onClick: () => openEdit(row) });
    }
    if (canDelete && !row.isOwner) {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, ids: [row._id] }),
      });
    }
    return actions;
  };

  return (
    <div>
      <PageHeader
        title="Users"
        description="Manage team accounts and their assigned roles."
        actions={
          canCreate ? (
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              New user
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        selectable={canDelete}
        selected={selected}
        onSelectChange={setSelected}
        rowActions={rowActions}
        exportFilename="users"
        toolbar={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search users..." className="w-full sm:w-64" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input h-9 w-32"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
            {selected.length > 0 && canDelete && (
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-muted">{selected.length} selected</span>
                <Button size="sm" variant="danger" icon={Trash2} onClick={() => setConfirm({ open: true, ids: selected })}>
                  Delete
                </Button>
              </div>
            )}
          </>
        }
        emptyTitle="No users found"
        emptyMessage="Invite a team member by creating a user account."
      />

      <Modal
        open={modal.open}
        onClose={() => !submitting && setModal({ open: false, record: null })}
        title={modal.record ? `Edit ${modal.record.name}` : 'New user'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal({ open: false, record: null })}>Cancel</Button>
            <Button variant="primary" type="submit" form="user-form" loading={submitting}>
              {modal.record ? 'Save changes' : 'Create user'}
            </Button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSubmit} className="space-y-3">
          {serverError && (
            <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{serverError}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Full name" required value={form.name} onChange={set('name')} />
            <Input label="Email" type="email" required value={form.email} onChange={set('email')} />
            <Input
              label={modal.record ? 'New password' : 'Password'}
              type="password"
              required={!modal.record}
              value={form.password}
              onChange={set('password')}
              hint={modal.record ? 'Leave blank to keep the current password.' : 'At least 6 characters.'}
            />
            <Select
              label="Role"
              value={form.roleId}
              onChange={set('roleId')}
              placeholder="Select role"
              options={roles.map((role) => ({ value: role._id, label: `${role.name} Â· level ${role.level}` }))}
            />
            <Input label="Designation" value={form.designation} onChange={set('designation')} />
            <Input label="Phone" value={form.phone} onChange={set('phone')} />
            <Select
              label="Status"
              value={form.status}
              onChange={set('status')}
              options={['active', 'inactive', 'suspended'].map((value) => ({ value, label: humanize(value) }))}
            />
          </div>
          {modal.record?.isOwner && (
            <p className="text-[11px] text-muted">The owner account permissions and status are protected.</p>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, ids: [] })}
        onConfirm={remove}
        loading={deleting}
        title={confirm.ids.length > 1 ? 'Delete selected users' : 'Delete user'}
        message={
          confirm.ids.length > 1
            ? `This will permanently delete ${confirm.ids.length} users. Owner/self accounts are protected. This action cannot be undone.`
            : 'This user account will be permanently removed. Their historical records remain intact.'
        }
        confirmLabel="Delete"
      />
    </div>
  );
}


