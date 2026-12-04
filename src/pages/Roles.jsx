import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import StatusBadge from '../components/ui/StatusBadge';
import DataTable from '../components/DataTable';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { Input, Textarea } from '../components/ui/FormFields';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { humanize } from '../lib/format';

const ACTIONS = ['create', 'read', 'update', 'delete', 'manage'];
const emptyForm = () => ({ name: '', description: '', level: 10, permissions: [] });

export default function Roles() {
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [grouped, setGrouped] = useState({});
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [modal, setModal] = useState({ open: false, record: null });
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [confirm, setConfirm] = useState({ open: false, role: null });
  const [deleting, setDeleting] = useState(false);

  const canCreate = hasPermission('roles:create');
  const canUpdate = hasPermission('roles:update');
  const canDelete = hasPermission('roles:delete');
  const isOwnerRole = modal.record?.isSystem && modal.record?.name === 'Owner';

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/roles');
      setRows(data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchRoles();
    api
      .get('/permissions')
      .then(({ data }) => setGrouped(data.data?.grouped || {}))
      .catch(() => {})
      .finally(() => setCatalogLoading(false));
  }, [fetchRoles]);

  const openCreate = () => {
    setServerError('');
    setForm(emptyForm());
    setModal({ open: true, record: null });
  };

  const openEdit = (record) => {
    setServerError('');
    setForm({
      name: record.name || '',
      description: record.description || '',
      level: record.level ?? 10,
      permissions: record.permissions || [],
    });
    setModal({ open: true, record });
  };

  const toggle = (key) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((permission) => permission !== key)
        : [...prev.permissions, key],
    }));
  };

  const toggleModule = (module, keys) => {
    const allSelected = keys.every((key) => form.permissions.includes(key));
    setForm((prev) => ({
      ...prev,
      permissions: allSelected
        ? prev.permissions.filter((permission) => !keys.includes(permission))
        : Array.from(new Set([...prev.permissions, ...keys])),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setServerError('');
    try {
      const payload = {
        name: form.name,
        description: form.description || undefined,
        level: Number(form.level || 10),
        permissions: form.permissions,
      };
      if (modal.record) {
        await api.put(`/roles/${modal.record._id}`, payload);
        toast.success('Role updated');
      } else {
        await api.post('/roles', payload);
        toast.success('Role created');
      }
      setModal({ open: false, record: null });
      fetchRoles();
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/roles/${confirm.role._id}`);
      toast.success('Role deleted');
      setConfirm({ open: false, role: null });
      fetchRoles();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Role',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-medium text-ink">{row.name}</span>
          {row.isSystem && <StatusBadge status="active" label="System" />}
        </div>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (row) => <span className="text-[12px] text-muted">{row.description || '—'}</span>,
    },
    { key: 'level', label: 'Level', align: 'right', render: (row) => row.level },
    {
      key: 'permissions',
      label: 'Permissions',
      align: 'right',
      render: (row) => (row.permissions || []).length,
      exportValue: (row) => (row.permissions || []).length,
    },
    { key: 'userCount', label: 'Users', align: 'right', render: (row) => row.userCount || 0 },
  ];

  const rowActions = (row) => {
    const actions = [];
    if (canUpdate) actions.push({ label: 'Edit role', icon: Pencil, onClick: () => openEdit(row) });
    if (canDelete && !row.isSystem) {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, role: row }),
      });
    }
    return actions;
  };

  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        description="Define what each role can view and change across the ERP."
        actions={
          canCreate ? (
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              New role
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowActions={rowActions}
        onRowClick={(row) => canUpdate && openEdit(row)}
        emptyTitle="No roles defined"
        emptyMessage="Create a role and assign permissions to your team."
      />

      <Modal
        open={modal.open}
        onClose={() => !submitting && setModal({ open: false, record: null })}
        title={modal.record ? `Edit role ${modal.record.name}` : 'New role'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal({ open: false, record: null })}>Cancel</Button>
            <Button variant="primary" type="submit" form="role-form" loading={submitting} disabled={isOwnerRole}>
              {modal.record ? 'Save changes' : 'Create role'}
            </Button>
          </>
        }
      >
        <form id="role-form" onSubmit={handleSubmit} className="space-y-3">
          {serverError && (
            <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{serverError}</div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <Input label="Role name" required value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} />
            <Input
              label="Level"
              type="number"
              min="1"
              max="100"
              value={form.level}
              onChange={(e) => setForm((prev) => ({ ...prev, level: e.target.value }))}
              hint="Higher level roles are more senior."
            />
            <Textarea
              label="Description"
              rows={1}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className="col-span-1"
            />
          </div>

          {isOwnerRole && (
            <p className="rounded border border-line bg-subtle px-3 py-2 text-[11px] text-muted">
              The Owner role always has full access and cannot be edited.
            </p>
          )}

          <div className="rounded border border-line">
            <div className="flex items-center gap-2 border-b border-line px-3 py-2">
              <ShieldCheck size={14} className="text-muted" />
              <span className="text-[12px] font-medium text-ink">Permissions</span>
              <span className="ml-auto text-[11px] text-muted">{form.permissions.length} selected</span>
            </div>
            {catalogLoading ? (
              <p className="px-3 py-4 text-center text-[12px] text-muted">Loading permission catalog...</p>
            ) : (
              <div className="max-h-[320px] overflow-y-auto">
                <table className="w-full">
                  <thead className="sticky top-0 bg-white">
                    <tr className="border-b border-line bg-subtle text-[11px] text-muted">
                      <th className="px-3 py-2 text-left font-medium">Module</th>
                      <th className="px-2 py-2 text-center font-medium">All</th>
                      {ACTIONS.map((action) => (
                        <th key={action} className="px-2 py-2 text-center font-medium">{humanize(action)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(grouped).map((module) => {
                      const entries = grouped[module];
                      const keys = ACTIONS.filter((action) =>
                        entries.some((permission) => permission.action === action)
                      ).map((action) => `${module}:${action}`);
                      const allSelected = keys.length > 0 && keys.every((key) => form.permissions.includes(key));
                      return (
                        <tr key={module} className="border-b border-line last:border-0">
                          <td className="px-3 py-1.5 text-[12px] text-ink">{humanize(module)}</td>
                          <td className="px-2 py-1.5 text-center">
                            <input
                              type="checkbox"
                              checked={allSelected}
                              disabled={isOwnerRole}
                              onChange={() => toggleModule(module, keys)}
                              className="h-3.5 w-3.5"
                            />
                          </td>
                          {ACTIONS.map((action) => {
                            const key = `${module}:${action}`;
                            const available = entries.some((permission) => permission.action === action);
                            return (
                              <td key={key} className="px-2 py-1.5 text-center">
                                {available ? (
                                  <input
                                    type="checkbox"
                                    checked={isOwnerRole ? true : form.permissions.includes(key)}
                                    disabled={isOwnerRole}
                                    onChange={() => toggle(key)}
                                    className="h-3.5 w-3.5"
                                  />
                                ) : (
                                  <span className="text-muted">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <p className="text-[11px] text-muted">
            Manage grants full control of a module. Individual actions can be combined as needed.
          </p>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, role: null })}
        onConfirm={remove}
        loading={deleting}
        title="Delete role"
        message="This role will be permanently deleted. Roles assigned to users cannot be removed."
        confirmLabel="Delete"
      />
    </div>
  );
}
