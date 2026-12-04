import { useCallback, useEffect, useState } from 'react';
import { Plus, Eye, Pencil, Send, CreditCard, Ban, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { Modal, Drawer, ConfirmDialog } from '../../components/ui/Modal';
import { SearchInput, LoadingState } from '../../components/ui/Misc';
import InvoiceForm from '../../components/InvoiceForm';
import PaymentModal from '../../components/PaymentModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, humanize } from '../../lib/format';

const STATUS_OPTIONS = ['draft', 'sent', 'partial', 'paid', 'overdue', 'void'].map((value) => ({
  value,
  label: humanize(value),
}));

export default function Invoices() {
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
  const [sort, setSort] = useState({ key: 'issueDate', dir: 'desc' });

  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const [modal, setModal] = useState({ open: false, record: null });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [payment, setPayment] = useState({ open: false, invoice: null });
  const [detail, setDetail] = useState({ open: false, invoice: null });
  const [confirm, setConfirm] = useState({ open: false, kind: null, invoice: null });
  const [actionLoading, setActionLoading] = useState(false);

  const canCreate = hasPermission('invoices:create');
  const canUpdate = hasPermission('invoices:update');
  const canDelete = hasPermission('invoices:delete');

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
      const { data } = await api.get('/invoices', { params });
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
      const { data } = await api.get('/invoices/summary');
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
    api.get('/clients', { params: { limit: 200 } }).then(({ data }) => setClients(data.data || [])).catch(() => {});
    api.get('/projects', { params: { limit: 200 } }).then(({ data }) => setProjects(data.data || [])).catch(() => {});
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
        await api.put(`/invoices/${modal.record._id}`, payload);
        toast.success('Invoice updated');
      } else {
        await api.post('/invoices', payload);
        toast.success('Invoice created');
      }
      setModal({ open: false, record: null });
      refresh();
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const runAction = async (kind, invoice) => {
    setActionLoading(true);
    try {
      if (kind === 'post') {
        const { data } = await api.post(`/invoices/${invoice._id}/send`);
        toast.success('Invoice posted to ledger');
        if (detail.open) setDetail({ open: true, invoice: data.data });
      }
      if (kind === 'void') {
        await api.post(`/invoices/${invoice._id}/void`);
        toast.success('Invoice voided');
        if (detail.open) setDetail({ open: false, invoice: null });
      }
      if (kind === 'delete') {
        await api.delete(`/invoices/${invoice._id}`);
        toast.success('Invoice deleted');
        if (detail.open) setDetail({ open: false, invoice: null });
      }
      setConfirm({ open: false, kind: null, invoice: null });
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice',
      sortable: true,
      render: (row) => <span className="font-mono text-[12px] font-medium text-ink">{row.invoiceNumber}</span>,
    },
    {
      key: 'clientId',
      label: 'Client',
      render: (row) => (
        <div>
          <p className="text-[13px] text-ink">{row.clientId?.name || '—'}</p>
          {row.clientId?.companyName && <p className="text-[11px] text-muted">{row.clientId.companyName}</p>}
        </div>
      ),
      exportValue: (row) => row.clientId?.name || '',
    },
    { key: 'issueDate', label: 'Issued', render: (row) => formatDate(row.issueDate) },
    {
      key: 'dueDate',
      label: 'Due',
      render: (row) => (
        <span
          className={
            row.balance > 0 && row.dueDate && new Date(row.dueDate) < new Date() ? 'text-danger' : ''
          }
        >
          {formatDate(row.dueDate)}
        </span>
      ),
    },
    { key: 'total', label: 'Total', align: 'right', render: (row) => formatCurrency(row.total) },
    { key: 'amountPaid', label: 'Paid', align: 'right', render: (row) => formatCurrency(row.amountPaid) },
    {
      key: 'balance',
      label: 'Balance',
      align: 'right',
      render: (row) => <span className="font-medium text-ink">{formatCurrency(row.balance)}</span>,
    },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const rowActions = (row) => {
    const actions = [{ label: 'View details', icon: Eye, onClick: () => setDetail({ open: true, invoice: row }) }];
    if (canUpdate && !row.journalEntryId && ['draft', 'sent'].includes(row.status)) {
      actions.push({ label: 'Edit', icon: Pencil, onClick: () => openEdit(row) });
    }
    if (canUpdate && !row.journalEntryId && row.status !== 'void') {
      actions.push({ label: 'Post to ledger', icon: Send, onClick: () => runAction('post', row) });
    }
    if (canUpdate && Number(row.balance) > 0 && !['void', 'draft'].includes(row.status)) {
      actions.push({ label: 'Record payment', icon: CreditCard, onClick: () => setPayment({ open: true, invoice: row }) });
    }
    if (canUpdate && row.status !== 'void') {
      actions.push({
        label: 'Void invoice',
        icon: Ban,
        danger: true,
        onClick: () => setConfirm({ open: true, kind: 'void', invoice: row }),
      });
    }
    if (canDelete && !row.journalEntryId) {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, kind: 'delete', invoice: row }),
      });
    }
    return actions;
  };

  const detailInvoice = detail.invoice;

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Issue invoices, track balances and post revenue to the ledger."
        actions={
          canCreate ? (
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              New invoice
            </Button>
          ) : null
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Outstanding</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(summary?.totalOutstanding || 0)}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Collected</p>
          <p className="mt-1 text-[18px] font-semibold text-success">{formatCurrency(summary?.totalPaid || 0)}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Overdue</p>
          <p className="mt-1 text-[18px] font-semibold text-danger">{formatCurrency(summary?.totalOverdue || 0)}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Invoices</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{summary?.invoiceCount || 0}</p>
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
        onRowClick={(row) => setDetail({ open: true, invoice: row })}
        exportFilename="invoices"
        toolbar={
          <>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search invoice number or notes..."
              className="w-full sm:w-64"
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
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
        emptyTitle="No invoices found"
        emptyMessage="Create your first invoice to start billing clients."
      />

      <Modal
        open={modal.open}
        onClose={() => !submitting && setModal({ open: false, record: null })}
        title={modal.record ? `Edit invoice ${modal.record.invoiceNumber}` : 'New invoice'}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal({ open: false, record: null })}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="invoice-form" loading={submitting}>
              {modal.record ? 'Save changes' : 'Create invoice'}
            </Button>
          </>
        }
      >
        <InvoiceForm
          key={modal.record?._id || 'new'}
          record={modal.record}
          clients={clients}
          projects={projects}
          onSubmit={handleSubmit}
          serverError={serverError}
        />
      </Modal>

      <PaymentModal
        open={payment.open}
        invoice={payment.invoice}
        onClose={() => setPayment({ open: false, invoice: null })}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, kind: null, invoice: null })}
        onConfirm={() => runAction(confirm.kind, confirm.invoice)}
        loading={actionLoading}
        title={confirm.kind === 'delete' ? 'Delete invoice' : 'Void invoice'}
        message={
          confirm.kind === 'delete'
            ? 'This draft invoice will be permanently deleted.'
            : 'Voiding will reverse the ledger posting for this invoice and set its balance to zero.'
        }
        confirmLabel={confirm.kind === 'delete' ? 'Delete' : 'Void invoice'}
      />

      <Drawer
        open={detail.open}
        onClose={() => setDetail({ open: false, invoice: null })}
        title={detailInvoice ? detailInvoice.invoiceNumber : 'Invoice'}
        description={detailInvoice?.clientId?.name || ''}
        width="lg"
      >
        {detailInvoice ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={detailInvoice.status} />
              {detailInvoice.journalEntryId ? (
                <span className="text-[11px] text-success">Posted to ledger</span>
              ) : (
                <span className="text-[11px] text-muted">Not posted</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-[12px]">
              <div><p className="text-muted">Issued</p><p className="text-ink">{formatDate(detailInvoice.issueDate)}</p></div>
              <div><p className="text-muted">Due</p><p className="text-ink">{formatDate(detailInvoice.dueDate)}</p></div>
              <div><p className="text-muted">Project</p><p className="text-ink">{detailInvoice.projectId?.name || '—'}</p></div>
              <div><p className="text-muted">Currency</p><p className="text-ink">{detailInvoice.currency || 'PKR'}</p></div>
            </div>

            <div className="overflow-hidden rounded border border-line">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line bg-subtle text-th text-muted">
                    <th className="px-3 py-2 text-left font-medium">Description</th>
                    <th className="px-3 py-2 text-left font-medium">Head / Sub</th>
                    <th className="px-3 py-2 text-right font-medium">Qty</th>
                    <th className="px-3 py-2 text-right font-medium">Rate</th>
                    <th className="px-3 py-2 text-right font-medium">Tax</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(detailInvoice.items || []).map((item, index) => (
                    <tr key={index} className="border-b border-line last:border-0">
                      <td className="px-3 py-2 text-[12px] text-ink">{item.description}</td>
                      <td className="px-3 py-2 text-[12px] text-muted">
                        {item.headId?.name ? (
                          <span>
                            {item.headId.name}
                            {item.subHeadId?.name ? ` / ${item.subHeadId.name}` : ''}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-2 text-right text-[12px] text-muted">{item.quantity}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-muted">{formatCurrency(item.rate)}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-muted">{item.taxRate || 0}%</td>
                      <td className="px-3 py-2 text-right text-[12px] text-ink">{formatCurrency(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 rounded border border-line px-3 py-2.5 text-[12px]">
              <div className="flex justify-between"><span className="text-muted">Subtotal</span><span className="text-ink">{formatCurrency(detailInvoice.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Tax</span><span className="text-ink">{formatCurrency(detailInvoice.taxTotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Discount</span><span className="text-ink">{formatCurrency(detailInvoice.discount)}</span></div>
              <div className="flex justify-between border-t border-line pt-1.5"><span className="font-medium text-ink">Total</span><span className="font-semibold text-ink">{formatCurrency(detailInvoice.total)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Paid</span><span className="text-ink">{formatCurrency(detailInvoice.amountPaid)}</span></div>
              <div className="flex justify-between"><span className="font-medium text-ink">Balance</span><span className="font-semibold text-ink">{formatCurrency(detailInvoice.balance)}</span></div>
            </div>

            {detailInvoice.notes && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Notes</p>
                <p className="mt-1 whitespace-pre-line text-[12px] text-ink">{detailInvoice.notes}</p>
              </div>
            )}
            {detailInvoice.terms && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Terms</p>
                <p className="mt-1 whitespace-pre-line text-[12px] text-ink">{detailInvoice.terms}</p>
              </div>
            )}
          </div>
        ) : (
          <LoadingState />
        )}
      </Drawer>
    </div>
  );
}
