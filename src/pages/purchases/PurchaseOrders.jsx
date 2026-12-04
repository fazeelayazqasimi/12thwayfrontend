import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, PackageCheck, Ban, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { SearchInput } from '../../components/ui/Misc';
import PurchaseForm from '../../components/PurchaseForm';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, humanize } from '../../lib/format';

const STATUS_OPTIONS = ['draft', 'ordered', 'received', 'cancelled'].map((value) => ({
  value,
  label: humanize(value),
}));

export default function PurchaseOrders() {
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState({ key: 'orderDate', dir: 'desc' });

  const [vendors, setVendors] = useState([]);
  const [inventory, setInventory] = useState([]);

  const [modal, setModal] = useState({ open: false, record: null });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [confirm, setConfirm] = useState({ open: false, kind: null, row: null });
  const [actionLoading, setActionLoading] = useState(false);

  const canCreate = hasPermission('purchases:create');
  const canUpdate = hasPermission('purchases:update');
  const canDelete = hasPermission('purchases:delete');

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
      const params = { page, limit: 20, sort: `${sort.dir === 'desc' ? '-' : ''}${sort.key}` };
      if (debouncedSearch) params.q = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/purchases', { params });
      setRows(data.data || []);
      setMeta(data.meta || null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, statusFilter, sort]);

  const fetchSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/purchases/summary');
      setSummary(data.data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    fetchSummary();
    api.get('/vendors', { params: { limit: 200 } }).then(({ data }) => setVendors(data.data || [])).catch(() => {});
    api.get('/inventory', { params: { limit: 500 } }).then(({ data }) => setInventory(data.data || [])).catch(() => {});
  }, [fetchSummary]);

  const refresh = () => {
    fetchList();
    fetchSummary();
  };

  const openCreate = () => {
    setServerError('');
    setModal({ open: true, record: null });
  };

  const openEdit = (record) => {
    setServerError('');
    setModal({ open: true, record });
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      if (modal.record) {
        await api.put(`/purchases/${modal.record._id}`, payload);
        toast.success('Purchase order updated');
      } else {
        await api.post('/purchases', payload);
        toast.success('Purchase order created');
      }
      setModal({ open: false, record: null });
      refresh();
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const runAction = async (kind, row) => {
    setActionLoading(true);
    try {
      if (kind === 'receive') {
        await api.post(`/purchases/${row._id}/receive`);
        toast.success('Stock received and payable recorded');
      }
      if (kind === 'cancel') {
        await api.post(`/purchases/${row._id}/cancel`);
        toast.success('Purchase order cancelled');
      }
      if (kind === 'delete') {
        await api.delete(`/purchases/${row._id}`);
        toast.success('Purchase order deleted');
      }
      setConfirm({ open: false, kind: null, row: null });
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'purchaseNumber',
      label: 'Purchase',
      sortable: true,
      render: (row) => <span className="font-mono text-[12px] font-medium text-ink">{row.purchaseNumber}</span>,
    },
    {
      key: 'vendorId',
      label: 'Vendor',
      render: (row) => <span className="text-[13px] text-ink">{row.vendorId?.name || '—'}</span>,
      exportValue: (row) => row.vendorId?.name || '',
    },
    { key: 'orderDate', label: 'Ordered', render: (row) => formatDate(row.orderDate) },
    { key: 'expectedDate', label: 'Expected', render: (row) => formatDate(row.expectedDate) },
    { key: 'total', label: 'Total', align: 'right', render: (row) => formatCurrency(row.total) },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const rowActions = (row) => {
    const actions = [];
    const editable = ['draft', 'ordered'].includes(row.status);
    if (canUpdate && editable) {
      actions.push({ label: 'Edit', icon: Pencil, onClick: () => openEdit(row) });
      actions.push({
        label: 'Receive stock',
        icon: PackageCheck,
        onClick: () => setConfirm({ open: true, kind: 'receive', row }),
      });
      actions.push({
        label: 'Cancel order',
        icon: Ban,
        danger: true,
        onClick: () => setConfirm({ open: true, kind: 'cancel', row }),
      });
    }
    if (canDelete && !row.journalEntryId) {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, kind: 'delete', row }),
      });
    }
    return actions;
  };

  return (
    <div>
      <PageHeader
        title="Purchase Orders"
        description="Order stock from vendors, receive goods and record payables."
        actions={
          canCreate ? (
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              New purchase order
            </Button>
          ) : null
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Open orders</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{summary?.pendingCount || 0}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Received orders</p>
          <p className="mt-1 text-[18px] font-semibold text-success">{summary?.receivedCount || 0}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Total ordered value</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(summary?.totalValue || 0)}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Received value</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(summary?.receivedValue || 0)}</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        rowActions={rowActions}
        exportFilename="purchase-orders"
        toolbar={
          <>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search purchase number or notes..."
              className="w-full sm:w-64"
            />
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              className="input h-9 w-36"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </>
        }
        emptyTitle="No purchase orders found"
        emptyMessage="Create your first purchase order to restock inventory."
      />

      <Modal
        open={modal.open}
        onClose={() => !submitting && setModal({ open: false, record: null })}
        title={modal.record ? `Edit purchase order ${modal.record.purchaseNumber}` : 'New purchase order'}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal({ open: false, record: null })}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="purchase-form" loading={submitting}>
              {modal.record ? 'Save changes' : 'Create purchase order'}
            </Button>
          </>
        }
      >
        <PurchaseForm
          key={modal.record?._id || 'new'}
          record={modal.record}
          vendors={vendors}
          inventory={inventory}
          onSubmit={handleSubmit}
          serverError={serverError}
        />
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, kind: null, row: null })}
        onConfirm={() => runAction(confirm.kind, confirm.row)}
        loading={actionLoading}
        title={
          confirm.kind === 'receive'
            ? 'Receive stock'
            : confirm.kind === 'cancel'
            ? 'Cancel purchase order'
            : 'Delete purchase order'
        }
        message={
          confirm.kind === 'receive'
            ? 'This will add the ordered quantities to inventory and record a payable to the vendor. This cannot be undone.'
            : confirm.kind === 'cancel'
            ? 'The purchase order will be marked as cancelled. No stock or payable will be recorded.'
            : 'This draft purchase order will be permanently deleted.'
        }
        confirmLabel={
          confirm.kind === 'receive' ? 'Receive stock' : confirm.kind === 'cancel' ? 'Cancel order' : 'Delete'
        }
      />
    </div>
  );
}
