import { useCallback, useEffect, useState } from 'react';
import { Plus, Eye, Pencil, ArrowRightLeft, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { Modal, Drawer, ConfirmDialog } from '../../components/ui/Modal';
import { SearchInput, LoadingState } from '../../components/ui/Misc';
import QuotationForm from '../../components/QuotationForm';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, humanize } from '../../lib/format';

const STATUS_OPTIONS = ['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted'].map((value) => ({
  value,
  label: humanize(value),
}));

export default function Quotations() {
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);

  const [modal, setModal] = useState({ open: false, record: null });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [detail, setDetail] = useState({ open: false, quotation: null });
  const [confirm, setConfirm] = useState({ open: false, mode: 'convert', quotation: null });
  const [actionLoading, setActionLoading] = useState(false);

  const canCreate = hasPermission('quotations:create');
  const canUpdate = hasPermission('quotations:update');
  const canDelete = hasPermission('quotations:delete');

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
      const params = { page, limit: 20, sort: '-issueDate' };
      if (debouncedSearch) params.q = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/quotations', { params });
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
    api.get('/clients', { params: { limit: 200 } }).then(({ data }) => setClients(data.data || [])).catch(() => {});
    api.get('/leads', { params: { limit: 200 } }).then(({ data }) => setLeads(data.data || [])).catch(() => {});
  }, []);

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
        await api.put(`/quotations/${modal.record._id}`, payload);
        toast.success('Quotation updated');
      } else {
        await api.post('/quotations', payload);
        toast.success('Quotation created');
      }
      setModal({ open: false, record: null });
      fetchList();
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const convert = async (quotation) => {
    setActionLoading(true);
    try {
      await api.post(`/quotations/${quotation._id}/convert`);
      toast.success('Quotation converted to invoice');
      setConfirm({ open: false, mode: 'convert', quotation: null });
      setDetail({ open: false, quotation: null });
      fetchList();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const remove = async (quotation) => {
    setActionLoading(true);
    try {
      await api.delete(`/quotations/${quotation._id}`);
      toast.success('Quotation deleted');
      setConfirm({ open: false, mode: 'convert', quotation: null });
      setDetail({ open: false, quotation: null });
      fetchList();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'quotationNumber',
      label: 'Quotation',
      render: (row) => <span className="font-mono text-[12px] font-medium text-ink">{row.quotationNumber}</span>,
    },
    {
      key: 'clientId',
      label: 'Client / Lead',
      render: (row) => row.clientId?.name || row.leadId?.name || '—',
      exportValue: (row) => row.clientId?.name || row.leadId?.name || '',
    },
    { key: 'issueDate', label: 'Issued', render: (row) => formatDate(row.issueDate) },
    { key: 'validUntil', label: 'Valid until', render: (row) => formatDate(row.validUntil) },
    { key: 'total', label: 'Total', align: 'right', render: (row) => formatCurrency(row.total) },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'convertedInvoiceId',
      label: 'Invoice',
      render: (row) => (row.convertedInvoiceId?.invoiceNumber || (row.convertedInvoiceId ? 'Converted' : '—')),
      exportValue: (row) => row.convertedInvoiceId?.invoiceNumber || '',
    },
  ];

  const rowActions = (row) => {
    const actions = [{ label: 'View details', icon: Eye, onClick: () => setDetail({ open: true, quotation: row }) }];
    if (canUpdate && !row.convertedInvoiceId && !['accepted', 'converted'].includes(row.status)) {
      actions.push({ label: 'Edit', icon: Pencil, onClick: () => openEdit(row) });
    }
    if (canUpdate && !row.convertedInvoiceId) {
      actions.push({
        label: 'Convert to invoice',
        icon: ArrowRightLeft,
        onClick: () => setConfirm({ open: true, mode: 'convert', quotation: row }),
      });
    }
    if (canDelete && !row.convertedInvoiceId) {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, mode: 'delete', quotation: row }),
      });
    }
    return actions;
  };

  const quotation = detail.quotation;

  return (
    <div>
      <PageHeader
        title="Quotations"
        description="Prepare proposals and convert accepted quotes into invoices."
        actions={
          canCreate ? (
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              New quotation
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
        rowActions={rowActions}
        onRowClick={(row) => setDetail({ open: true, quotation: row })}
        exportFilename="quotations"
        toolbar={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search quotations..." className="w-full sm:w-64" />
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
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </>
        }
        emptyTitle="No quotations found"
        emptyMessage="Create a quotation to send proposals to clients and leads."
      />

      <Modal
        open={modal.open}
        onClose={() => !submitting && setModal({ open: false, record: null })}
        title={modal.record ? `Edit ${modal.record.quotationNumber}` : 'New quotation'}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal({ open: false, record: null })}>Cancel</Button>
            <Button variant="primary" type="submit" form="quotation-form" loading={submitting}>
              {modal.record ? 'Save changes' : 'Create quotation'}
            </Button>
          </>
        }
      >
        <QuotationForm
          key={modal.record?._id || 'new'}
          record={modal.record}
          clients={clients}
          leads={leads}
          onSubmit={handleSubmit}
          serverError={serverError}
        />
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, mode: 'convert', quotation: null })}
        onConfirm={() => (confirm.mode === 'delete' ? remove(confirm.quotation) : convert(confirm.quotation))}
        loading={actionLoading}
        title={confirm.mode === 'delete' ? 'Delete quotation' : 'Convert to invoice'}
        message={
          confirm.mode === 'delete'
            ? 'This quotation will be permanently deleted.'
            : 'A draft invoice will be created from this quotation with a 30 day payment term. You can edit the invoice afterwards.'
        }
        confirmLabel={confirm.mode === 'delete' ? 'Delete' : 'Convert'}
      />

      <Drawer
        open={detail.open}
        onClose={() => setDetail({ open: false, quotation: null })}
        title={quotation ? quotation.quotationNumber : 'Quotation'}
        description={quotation?.clientId?.name || quotation?.leadId?.name || ''}
        width="lg"
      >
        {quotation ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={quotation.status} />
              {quotation.convertedInvoiceId && (
                <span className="text-[11px] text-success">
                  Converted to {quotation.convertedInvoiceId.invoiceNumber || 'invoice'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 text-[12px]">
              <div><p className="text-muted">Issued</p><p className="text-ink">{formatDate(quotation.issueDate)}</p></div>
              <div><p className="text-muted">Valid until</p><p className="text-ink">{formatDate(quotation.validUntil)}</p></div>
            </div>
            <div className="overflow-hidden rounded border border-line">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line bg-subtle text-th text-muted">
                    <th className="px-3 py-2 text-left font-medium">Description</th>
                    <th className="px-3 py-2 text-left font-medium">Head / Sub</th>
                    <th className="px-3 py-2 text-right font-medium">Qty</th>
                    <th className="px-3 py-2 text-right font-medium">Rate</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(quotation.items || []).map((item, index) => (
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
                      <td className="px-3 py-2 text-right text-[12px] text-ink">{formatCurrency(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-1.5 rounded border border-line px-3 py-2.5 text-[12px]">
              <div className="flex justify-between"><span className="text-muted">Subtotal</span><span className="text-ink">{formatCurrency(quotation.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Tax</span><span className="text-ink">{formatCurrency(quotation.taxTotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Discount</span><span className="text-ink">{formatCurrency(quotation.discount)}</span></div>
              <div className="flex justify-between border-t border-line pt-1.5"><span className="font-medium text-ink">Total</span><span className="font-semibold text-ink">{formatCurrency(quotation.total)}</span></div>
            </div>
            {quotation.notes && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Notes</p>
                <p className="mt-1 whitespace-pre-line text-[12px] text-ink">{quotation.notes}</p>
              </div>
            )}
            {quotation.terms && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Terms</p>
                <p className="mt-1 whitespace-pre-line text-[12px] text-ink">{quotation.terms}</p>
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
