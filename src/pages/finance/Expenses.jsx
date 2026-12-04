import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, CheckCircle2, Banknote, XCircle, Trash2, Eye } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { Modal, Drawer, ConfirmDialog } from '../../components/ui/Modal';
import { SearchInput, LoadingState } from '../../components/ui/Misc';
import { Field, Input, Select, Textarea } from '../../components/ui/FormFields';
import HeadAccountSelect from '../../components/HeadAccountSelect';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, humanize, toInputDate } from '../../lib/format';

const METHODS = ['cash', 'bank_transfer', 'card', 'cheque', 'online', 'other'];
const STATUSES = ['pending', 'approved', 'paid', 'rejected'];

const emptyForm = () => ({
  vendorId: '',
  category: '',
  headId: '',
  subHeadId: '',
  description: '',
  amount: '',
  taxAmount: '',
  date: new Date().toISOString().slice(0, 10),
  paymentMethod: 'cash',
  isPayable: false,
  notes: '',
});

export default function Expenses() {
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [vendors, setVendors] = useState([]);

  const [modal, setModal] = useState({ open: false, record: null });
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [detail, setDetail] = useState({ open: false, expense: null });
  const [confirm, setConfirm] = useState({ open: false, mode: null, expense: null });
  const [actionLoading, setActionLoading] = useState(false);

  const canCreate = hasPermission('expenses:create');
  const canUpdate = hasPermission('expenses:update');
  const canDelete = hasPermission('expenses:delete');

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
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/expenses', { params });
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
    api.get('/vendors', { params: { limit: 200 } }).then(({ data }) => setVendors(data.data || [])).catch(() => {});
  }, []);

  const openCreate = () => {
    setServerError('');
    setForm(emptyForm());
    setModal({ open: true, record: null });
  };

  const openEdit = (record) => {
    setServerError('');
    setForm({
      vendorId: record.vendorId?._id || record.vendorId || '',
      category: record.category || '',
      headId: record.headId?._id || record.headId || '',
      subHeadId: record.subHeadId?._id || record.subHeadId || '',
      description: record.description || '',
      amount: record.amount ?? '',
      taxAmount: record.taxAmount ?? '',
      date: toInputDate(record.date),
      paymentMethod: record.paymentMethod || 'cash',
      isPayable: Boolean(record.isPayable),
      notes: record.notes || '',
    });
    setModal({ open: true, record });
  };

  const set = (field) => (event) =>
    setForm((prev) => ({
      ...prev,
      [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
    }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setServerError('');
    const payload = {
      vendorId: form.vendorId || undefined,
      category: form.category || undefined,
      headId: form.headId || undefined,
      subHeadId: form.subHeadId || undefined,
      description: form.description,
      amount: Number(form.amount || 0),
      taxAmount: Number(form.taxAmount || 0),
      date: form.date || undefined,
      paymentMethod: form.paymentMethod,
      isPayable: form.isPayable,
      notes: form.notes || undefined,
    };
    try {
      if (modal.record) {
        await api.put(`/expenses/${modal.record._id}`, payload);
        toast.success('Expense updated');
      } else {
        await api.post('/expenses', payload);
        toast.success('Expense created');
      }
      setModal({ open: false, record: null });
      fetchList();
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const runAction = async (mode, expense) => {
    setActionLoading(true);
    try {
      if (mode === 'delete') {
        await api.delete(`/expenses/${expense._id}`);
        toast.success('Expense deleted');
      } else {
        await api.post(`/expenses/${expense._id}/${mode}`);
        toast.success(
          mode === 'approve' ? 'Expense approved and posted' : mode === 'pay' ? 'Expense paid' : 'Expense rejected'
        );
      }
      setConfirm({ open: false, mode: null, expense: null });
      setDetail({ open: false, expense: null });
      fetchList();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'expenseNumber',
      label: 'Expense',
      render: (row) => <span className="font-mono text-[12px] font-medium text-ink">{row.expenseNumber}</span>,
    },
    { key: 'date', label: 'Date', render: (row) => formatDate(row.date) },
    {
      key: 'vendorId',
      label: 'Vendor',
      render: (row) => row.vendorId?.name || '—',
      exportValue: (row) => row.vendorId?.name || '',
    },
    {
      key: 'description',
      label: 'Description',
      render: (row) => (
        <div>
          <p className="text-[13px] text-ink">{row.description}</p>
          {row.category && <p className="text-[11px] text-muted">{row.category}</p>}
        </div>
      ),
    },
    {
      key: 'subHeadId',
      label: 'Head / Sub',
      render: (row) =>
        [row.headId?.name, row.subHeadId?.name].filter(Boolean).join(' › ') || '—',
      exportValue: (row) => [row.headId?.name, row.subHeadId?.name].filter(Boolean).join(' › '),
    },
    {
      key: 'isPayable',
      label: 'Payable',
      render: (row) => (row.isPayable ? <StatusBadge status="pending" label="Payable" /> : <span className="text-muted">—</span>),
      exportValue: (row) => (row.isPayable ? 'Yes' : 'No'),
    },
    {
      key: 'total',
      label: 'Total',
      align: 'right',
      render: (row) => <span className="font-medium text-ink">{formatCurrency(row.total)}</span>,
    },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const rowActions = (row) => {
    const actions = [{ label: 'View details', icon: Eye, onClick: () => setDetail({ open: true, expense: row }) }];
    if (canUpdate && !row.journalEntryId) {
      actions.push({ label: 'Edit', icon: Pencil, onClick: () => openEdit(row) });
    }
    if (canUpdate && row.status === 'pending' && !row.journalEntryId) {
      actions.push({
        label: 'Approve',
        icon: CheckCircle2,
        onClick: () => setConfirm({ open: true, mode: 'approve', expense: row }),
      });
      actions.push({
        label: 'Reject',
        icon: XCircle,
        danger: true,
        onClick: () => setConfirm({ open: true, mode: 'reject', expense: row }),
      });
    }
    if (canUpdate && !['paid', 'rejected'].includes(row.status)) {
      actions.push({
        label: 'Mark as paid',
        icon: Banknote,
        onClick: () => setConfirm({ open: true, mode: 'pay', expense: row }),
      });
    }
    if (canDelete && !row.journalEntryId) {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, mode: 'delete', expense: row }),
      });
    }
    return actions;
  };

  const expense = detail.expense;

  return (
    <div>
      <PageHeader
        title="Expenses"
        description="Record operating costs, approve them and settle vendor payables."
        actions={
          canCreate ? (
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              New expense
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
        onRowClick={(row) => setDetail({ open: true, expense: row })}
        exportFilename="expenses"
        toolbar={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search expenses..." className="w-full sm:w-64" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input h-9 w-36"
            >
              <option value="">All statuses</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>{humanize(value)}</option>
              ))}
            </select>
          </>
        }
        emptyTitle="No expenses found"
        emptyMessage="Record a vendor bill or operating cost to get started."
      />

      <Modal
        open={modal.open}
        onClose={() => !submitting && setModal({ open: false, record: null })}
        title={modal.record ? `Edit ${modal.record.expenseNumber}` : 'New expense'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal({ open: false, record: null })}>Cancel</Button>
            <Button variant="primary" type="submit" form="expense-form" loading={submitting}>
              {modal.record ? 'Save changes' : 'Create expense'}
            </Button>
          </>
        }
      >
        <form id="expense-form" onSubmit={handleSubmit} className="space-y-3">
          {serverError && (
            <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{serverError}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Vendor"
              value={form.vendorId}
              onChange={set('vendorId')}
              placeholder="Select vendor (optional)"
              options={vendors.map((vendor) => ({ value: vendor._id, label: vendor.name }))}
            />
            <Input label="Category" value={form.category} onChange={set('category')} placeholder="Rent, utilities, travel..." />
            <div className="col-span-2">
              <HeadAccountSelect
                headId={form.headId}
                subHeadId={form.subHeadId}
                onChange={(headId, subHeadId) =>
                  setForm((prev) => ({ ...prev, headId, subHeadId }))
                }
              />
            </div>
            <Input
              label="Description"
              required
              value={form.description}
              onChange={set('description')}
              className="col-span-2"
            />
            <Input label="Amount" type="number" min="0.01" step="0.01" required value={form.amount} onChange={set('amount')} />
            <Input label="Tax amount" type="number" min="0" step="0.01" value={form.taxAmount} onChange={set('taxAmount')} />
            <Input label="Date" type="date" value={form.date} onChange={set('date')} />
            <Select
              label="Payment method"
              value={form.paymentMethod}
              onChange={set('paymentMethod')}
              options={METHODS.map((value) => ({ value, label: humanize(value) }))}
            />
            <label className="col-span-2 flex items-center gap-2 text-[12px] text-ink">
              <input type="checkbox" checked={form.isPayable} onChange={set('isPayable')} className="h-4 w-4 rounded border-line" />
              Payable to vendor (track as accounts payable)
            </label>
            <Field label="Notes" className="col-span-2">
              <Textarea rows={2} value={form.notes} onChange={set('notes')} />
            </Field>
          </div>
          <p className="text-[11px] text-muted">
            New expenses are created as pending. Approving posts the cost to the ledger; marking as paid clears the payable.
          </p>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, mode: null, expense: null })}
        onConfirm={() => runAction(confirm.mode, confirm.expense)}
        loading={actionLoading}
        title={
          confirm.mode === 'delete'
            ? 'Delete expense'
            : confirm.mode === 'approve'
            ? 'Approve expense'
            : confirm.mode === 'pay'
            ? 'Mark expense as paid'
            : 'Reject expense'
        }
        message={
          confirm.mode === 'delete'
            ? 'This expense will be permanently deleted.'
            : confirm.mode === 'approve'
            ? 'Approval posts the expense to the general ledger.'
            : confirm.mode === 'pay'
            ? 'This records settlement of the expense and updates cash or bank.'
            : 'The expense will be marked rejected and will not be posted.'
        }
        confirmLabel={
          confirm.mode === 'delete'
            ? 'Delete'
            : confirm.mode === 'approve'
            ? 'Approve'
            : confirm.mode === 'pay'
            ? 'Mark paid'
            : 'Reject'
        }
      />

      <Drawer
        open={detail.open}
        onClose={() => setDetail({ open: false, expense: null })}
        title={expense ? expense.expenseNumber : 'Expense'}
        description={expense?.vendorId?.name || expense?.category || ''}
        width="md"
      >
        {expense ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={expense.status} />
              <span className="text-[18px] font-semibold text-ink">{formatCurrency(expense.total)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-[12px]">
              <div><p className="text-muted">Date</p><p className="text-ink">{formatDate(expense.date)}</p></div>
              <div><p className="text-muted">Method</p><p className="text-ink">{humanize(expense.paymentMethod)}</p></div>
              <div><p className="text-muted">Amount</p><p className="text-ink">{formatCurrency(expense.amount)}</p></div>
              <div><p className="text-muted">Tax</p><p className="text-ink">{formatCurrency(expense.taxAmount)}</p></div>
              <div><p className="text-muted">Payable</p><p className="text-ink">{expense.isPayable ? 'Yes' : 'No'}</p></div>
              <div><p className="text-muted">Paid at</p><p className="text-ink">{expense.paidAt ? formatDate(expense.paidAt) : '—'}</p></div>
              <div className="col-span-2"><p className="text-muted">Head / Sub</p><p className="text-ink">{[expense.headId?.name, expense.subHeadId?.name].filter(Boolean).join(' › ') || '—'}</p></div>
              <div className="col-span-2"><p className="text-muted">Description</p><p className="text-ink">{expense.description}</p></div>
              <div className="col-span-2"><p className="text-muted">Notes</p><p className="text-ink">{expense.notes || '—'}</p></div>
            </div>
            {expense.journalEntryId && (
              <p className="rounded border border-line bg-subtle px-3 py-2 text-[11px] text-muted">Posted to the general ledger.</p>
            )}
          </div>
        ) : (
          <LoadingState />
        )}
      </Drawer>
    </div>
  );
}
