import { useCallback, useEffect, useState } from 'react';
import { Plus, Eye } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { Drawer } from '../../components/ui/Modal';
import { SearchInput, LoadingState } from '../../components/ui/Misc';
import PaymentModal from '../../components/PaymentModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, formatDateTime, humanize } from '../../lib/format';

const METHOD_OPTIONS = ['cash', 'bank_transfer', 'card', 'cheque', 'online', 'other'];

export default function Payments() {
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [direction, setDirection] = useState('');
  const [method, setMethod] = useState('');
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [detail, setDetail] = useState({ open: false, payment: null });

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
      const params = { page, limit: 20, sort: '-date' };
      if (debouncedSearch) params.q = debouncedSearch;
      if (direction) params.direction = direction;
      if (method) params.method = method;
      const { data } = await api.get('/payments', { params });
      setRows(data.data || []);
      setMeta(data.meta || null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, direction, method]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const columns = [
    {
      key: 'paymentNumber',
      label: 'Number',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-[12px] font-medium text-ink">{row.paymentNumber}</span>
          <StatusBadge status={row.direction === 'incoming' ? 'active' : 'draft'} />
        </div>
      ),
      exportValue: (row) => row.paymentNumber,
    },
    { key: 'date', label: 'Date', render: (row) => formatDate(row.date) },
    {
      key: 'party',
      label: 'Party',
      render: (row) => row.clientId?.name || row.vendorId?.name || '—',
      exportValue: (row) => row.clientId?.name || row.vendorId?.name || '',
    },
    {
      key: 'reference',
      label: 'Reference',
      render: (row) => (
        <span className="text-[12px] text-muted">
          {row.invoiceId?.invoiceNumber || row.expenseId?.expenseNumber || row.reference || '—'}
        </span>
      ),
      exportValue: (row) => row.invoiceId?.invoiceNumber || row.expenseId?.expenseNumber || row.reference || '',
    },
    { key: 'method', label: 'Method', render: (row) => humanize(row.method) },
    {
      key: 'amount',
      label: 'Amount',
      align: 'right',
      render: (row) => (
        <span className={row.direction === 'incoming' ? 'font-medium text-success' : 'font-medium text-ink'}>
          {row.direction === 'incoming' ? '+' : '−'}
          {formatCurrency(row.amount)}
        </span>
      ),
    },
  ];

  const payment = detail.payment;

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Record receipts from customers and payments to vendors — linked to an invoice or expense when needed."
        actions={
          hasPermission('payments:create') ? (
            <Button variant="primary" icon={Plus} onClick={() => setPaymentOpen(true)}>
              Record payment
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
        rowActions={(row) => [
          { label: 'View details', icon: Eye, onClick: () => setDetail({ open: true, payment: row }) },
        ]}
        onRowClick={(row) => setDetail({ open: true, payment: row })}
        exportFilename="payments"
        toolbar={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search payments..." className="w-full sm:w-64" />
            <select
              value={direction}
              onChange={(e) => {
                setDirection(e.target.value);
                setPage(1);
              }}
              className="input h-9 w-36"
            >
              <option value="">All directions</option>
              <option value="incoming">Incoming</option>
              <option value="outgoing">Outgoing</option>
            </select>
            <select
              value={method}
              onChange={(e) => {
                setMethod(e.target.value);
                setPage(1);
              }}
              className="input h-9 w-36"
            >
              <option value="">All methods</option>
              {METHOD_OPTIONS.map((value) => (
                <option key={value} value={value}>{humanize(value)}</option>
              ))}
            </select>
          </>
        }
        emptyTitle="No payments found"
        emptyMessage="Record a customer receipt or a vendor payment to see it here."
      />

      <PaymentModal open={paymentOpen} onClose={() => setPaymentOpen(false)} onSaved={fetchList} />

      <Drawer
        open={detail.open}
        onClose={() => setDetail({ open: false, payment: null })}
        title={payment ? payment.paymentNumber : 'Payment'}
        description={payment ? `${humanize(payment.direction)} · ${humanize(payment.method)}` : ''}
        width="md"
      >
        {payment ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={payment.status} />
              <span className="text-[18px] font-semibold text-ink">{formatCurrency(payment.amount)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-[12px]">
              <div><p className="text-muted">Date</p><p className="text-ink">{formatDate(payment.date)}</p></div>
              <div><p className="text-muted">Recorded</p><p className="text-ink">{formatDateTime(payment.createdAt)}</p></div>
              <div><p className="text-muted">Client</p><p className="text-ink">{payment.clientId?.name || '—'}</p></div>
              <div><p className="text-muted">Vendor</p><p className="text-ink">{payment.vendorId?.name || '—'}</p></div>
              <div><p className="text-muted">Invoice</p><p className="text-ink">{payment.invoiceId?.invoiceNumber || '—'}</p></div>
              <div><p className="text-muted">Expense</p><p className="text-ink">{payment.expenseId?.expenseNumber || '—'}</p></div>
              <div><p className="text-muted">Account</p><p className="text-ink">{payment.accountId?.name || 'Default'}</p></div>
              <div><p className="text-muted">Reference</p><p className="text-ink">{payment.reference || '—'}</p></div>
              <div className="col-span-2"><p className="text-muted">Notes</p><p className="text-ink">{payment.notes || '—'}</p></div>
            </div>
            {payment.journalEntryId && (
              <p className="rounded border border-line bg-subtle px-3 py-2 text-[11px] text-muted">
                Posted to the general ledger.
              </p>
            )}
          </div>
        ) : (
          <LoadingState />
        )}
      </Drawer>
    </div>
  );
}
