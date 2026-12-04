import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api';
import PageHeader from './ui/PageHeader';
import Button from './ui/Button';
import DataTable from './DataTable';
import { Modal, ConfirmDialog } from './ui/Modal';
import { SearchInput } from './ui/Misc';
import ResourceForm from './ResourceForm';
import useLookups from '../hooks/useLookups';
import { invalidateAccountHeads } from '../hooks/useAccountHeads';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const LIMIT = 20;

export default function ResourcePage({ resource }) {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const { lookups, refresh: refreshLookups } = useLookups(resource.fields || []);
  const tree = resource.tree;

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selected, setSelected] = useState([]);
  const [summary, setSummary] = useState(null);

  const [modal, setModal] = useState({ open: false, record: null });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [confirm, setConfirm] = useState({ open: false, ids: [] });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = tree ? { page: 1, limit: 500 } : { page, limit: LIMIT };
      if (debouncedSearch) params.q = debouncedSearch;
      if (sort?.key) params.sort = `${sort.dir === 'desc' ? '-' : ''}${sort.key}`;
      if (resource.filterField && filter) params[resource.filterField.name] = filter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const [listRes, summaryRes] = await Promise.all([
        api.get(resource.endpoint, { params }),
        resource.summaryEndpoint ? api.get(resource.summaryEndpoint).catch(() => null) : Promise.resolve(null),
      ]);
      setItems(listRes.data?.data || []);
      setMeta(tree ? null : listRes.data?.meta || null);
      setSummary(summaryRes?.data?.data || null);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setItems([]);
      setMeta(null);
      setSummary(null);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, sort, filter, startDate, endDate, resource.endpoint, resource.summaryEndpoint, resource.tree]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const canCreate = resource.canCreate !== false && hasPermission(`${resource.module}:create`);
  const canUpdate = resource.canUpdate !== false && hasPermission(`${resource.module}:update`);
  const canDelete = resource.canDelete !== false && hasPermission(`${resource.module}:delete`);
  const canBulkDelete = resource.bulkDelete !== false && canDelete;

  const openCreate = () => {
    setServerError('');
    setModal({ open: true, record: null });
  };

  const openEdit = (record) => {
    setServerError('');
    setModal({ open: true, record });
  };

  const closeModal = () => {
    if (submitting) return;
    setModal({ open: false, record: null });
    setServerError('');
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      if (modal.record) {
        await api.put(`${resource.endpoint}/${modal.record._id}`, payload);
        toast.success(`${resource.title.slice(0, -1)} updated`);
      } else {
        await api.post(resource.endpoint, payload);
        toast.success(`${resource.title.slice(0, -1)} created`);
      }
      setModal({ open: false, record: null });
      if (resource.endpoint === '/account-heads') invalidateAccountHeads();
      refreshLookups();
      fetchData();
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const actionContext = {
    refetch: fetchData,
    toast,
    post: async (path, body) => {
      try {
        await api.post(path, body);
        toast.success('Action completed');
        fetchData();
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    },
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      if (confirm.ids.length === 1) {
        await api.delete(`${resource.endpoint}/${confirm.ids[0]}`);
      } else {
        await api.post(`${resource.endpoint}/bulk-delete`, { ids: confirm.ids });
      }
      toast.success(confirm.ids.length > 1 ? 'Records deleted' : 'Record deleted');
      setConfirm({ open: false, ids: [] });
      setSelected([]);
      if (resource.endpoint === '/account-heads') invalidateAccountHeads();
      refreshLookups();
      fetchData();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const rowActions = (row) => {
    const actions = [];
    if (canUpdate) {
      actions.push({ label: 'Edit', icon: Pencil, onClick: () => openEdit(row) });
    }
    if (resource.extraActions) {
      resource.extraActions(row).forEach((action) =>
        actions.push({
          ...action,
          onClick: () => action.onClick(actionContext),
        })
      );
    }
    if (canDelete) {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, ids: [row._id] }),
      });
    }
    return actions;
  };

  const toolbar = (
    <>
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder={resource.searchPlaceholder || 'Search...'}
        className="w-full sm:w-64"
      />
      {resource.filterField && (
        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
          className="input h-9 w-40"
        >
          <option value="">All {resource.filterField.label}</option>
          {resource.filterField.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      )}
      {resource.dateField && (
        <>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="input h-9 w-36"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="input h-9 w-36"
          />
        </>
      )}
      {selected.length > 0 && canBulkDelete && (
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-muted">{selected.length} selected</span>
          <Button
            size="sm"
            variant="danger"
            icon={Trash2}
            onClick={() => setConfirm({ open: true, ids: selected })}
          >
            Delete
          </Button>
        </div>
      )}
    </>
  );

  const columns = useMemo(() => resource.columns, [resource]);

  return (
    <div>
      <PageHeader
        title={resource.title}
        description={resource.description}
        actions={
          canCreate ? (
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              Add {resource.title.replace(/s$/, '')}
            </Button>
          ) : null
        }
      />

      {resource.summaryCards ? (
        <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(typeof resource.summaryCards === 'function' ? resource.summaryCards({ summary, meta, items }) : resource.summaryCards).map((card) => (
            <div key={card.label} className="rounded border border-line bg-white px-4 py-3">
              <p className="text-[11px] text-muted">{card.label}</p>
              <p className="mt-1 text-[18px] font-semibold text-ink">{card.value ?? '—'}</p>
            </div>
          ))}
        </div>
      ) : null}

      <DataTable
        columns={columns}
        rows={items}
        tree={tree}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        selectable={canBulkDelete}
        selected={selected}
        onSelectChange={setSelected}
        rowActions={canUpdate || canDelete || resource.extraActions ? rowActions : undefined}
        toolbar={toolbar}
        exportFilename={resource.title.toLowerCase().replace(/\s+/g, '-')}
        emptyTitle={`No ${resource.title.toLowerCase()} found`}
      />

      <Modal
        open={modal.open}
        onClose={closeModal}
        title={modal.record ? `Edit ${resource.title.replace(/s$/, '')}` : `New ${resource.title.replace(/s$/, '')}`}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="resource-form" loading={submitting}>
              {modal.record ? 'Save changes' : 'Create'}
            </Button>
          </>
        }
      >
        <ResourceForm
          key={modal.record?._id || 'new'}
          resource={resource}
          record={modal.record}
          lookups={lookups}
          onSubmit={handleSubmit}
          submitting={submitting}
          serverError={serverError}
        />
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, ids: [] })}
        onConfirm={handleDelete}
        loading={deleting}
        title={confirm.ids.length > 1 ? 'Delete selected records' : 'Delete record'}
        message={
          confirm.ids.length > 1
            ? `This will permanently delete ${confirm.ids.length} records. This action cannot be undone.`
            : 'This will permanently delete this record. This action cannot be undone.'
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
