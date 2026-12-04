import { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../lib/api';
import { Modal } from './ui/Modal';
import Button from './ui/Button';
import { Field, Input, Select, Textarea } from './ui/FormFields';
import { useToast } from '../context/ToastContext';
import { formatCurrency, humanize } from '../lib/format';

const METHOD_OPTIONS = ['cash', 'bank_transfer', 'card', 'cheque', 'online', 'other'].map((value) => ({
  value,
  label: humanize(value),
}));

const today = () => new Date().toISOString().slice(0, 10);

const idOf = (value) => (value && typeof value === 'object' ? value._id : value);

const emptyList = { data: { data: [] } };

export default function PaymentModal({ open, onClose, invoice, onSaved }) {
  const toast = useToast();
  const [clients, setClients] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState({
    direction: 'incoming',
    clientId: '',
    vendorId: '',
    invoiceId: '',
    expenseId: '',
    amount: '',
    method: 'bank_transfer',
    accountId: '',
    date: today(),
    reference: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    const preset = invoice
      ? {
          direction: 'incoming',
          invoiceId: invoice._id,
          amount: invoice.balance ?? invoice.total ?? '',
          clientId: idOf(invoice.clientId) || '',
          vendorId: '',
          expenseId: '',
        }
      : {
          direction: 'incoming',
          invoiceId: '',
          amount: '',
          clientId: '',
          vendorId: '',
          expenseId: '',
        };
    setForm((prev) => ({ ...prev, ...preset, method: prev.method || 'bank_transfer', date: today(), reference: '', notes: '' }));
    setLoading(true);
    Promise.all([
      api.get('/clients', { params: { limit: 300 } }).catch(() => emptyList),
      api.get('/vendors', { params: { limit: 300 } }).catch(() => emptyList),
      api.get('/invoices', { params: { limit: 200, sort: '-issueDate' } }).catch(() => emptyList),
      api.get('/expenses', { params: { limit: 200, sort: '-date' } }).catch(() => emptyList),
      api.get('/accounts', { params: { limit: 100 } }).catch(() => emptyList),
    ])
      .then(([clientRes, vendorRes, invoiceRes, expenseRes, accountRes]) => {
        setClients(clientRes.data.data || []);
        setVendors(vendorRes.data.data || []);
        setInvoices(
          (invoiceRes.data.data || []).filter(
            (inv) => Number(inv.balance) > 0 && !['void', 'draft', 'paid'].includes(inv.status)
          )
        );
        setExpenses(
          (expenseRes.data.data || []).filter(
            (exp) => exp.status !== 'paid' && exp.status !== 'rejected'
          )
        );
        setAccounts(accountRes.data.data || []);
      })
      .finally(() => setLoading(false));
  }, [open, invoice]);

  const incoming = form.direction === 'incoming';

  const invoiceOptions = useMemo(() => {
    if (!form.clientId) return invoices;
    return invoices.filter((inv) => idOf(inv.clientId) === form.clientId);
  }, [invoices, form.clientId]);

  const expenseOptions = useMemo(() => {
    if (!form.vendorId) return expenses;
    return expenses.filter((exp) => idOf(exp.vendorId) === form.vendorId);
  }, [expenses, form.vendorId]);

  const selected = useMemo(
    () => invoices.find((inv) => inv._id === form.invoiceId) || (invoice?._id === form.invoiceId ? invoice : null),
    [invoices, invoice, form.invoiceId]
  );

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const selectInvoice = (event) => {
    const id = event.target.value;
    const found = invoices.find((inv) => inv._id === id);
    setForm((prev) => ({
      ...prev,
      invoiceId: id,
      amount: found ? found.balance : prev.amount,
      clientId: found ? idOf(found.clientId) || prev.clientId : prev.clientId,
    }));
  };

  const changeClient = (event) => {
    const clientId = event.target.value;
    setForm((prev) => {
      const stillValid = invoices.find(
        (inv) => inv._id === prev.invoiceId && idOf(inv.clientId) === clientId
      );
      return {
        ...prev,
        clientId,
        invoiceId: stillValid ? prev.invoiceId : '',
        amount: stillValid ? prev.amount : '',
      };
    });
  };

  const changeDirection = (direction) =>
    setForm((prev) => ({
      ...prev,
      direction,
      invoiceId: direction === 'incoming' ? prev.invoiceId : '',
      expenseId: direction === 'outgoing' ? prev.expenseId : '',
    }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.amount || Number(form.amount) <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (incoming && !form.clientId && !form.invoiceId) {
      setError('Select the customer this receipt is from.');
      return;
    }
    if (!incoming && !form.vendorId) {
      setError('Select the vendor this payment is to.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.post('/payments', {
        direction: form.direction,
        clientId: incoming ? form.clientId || undefined : undefined,
        vendorId: !incoming ? form.vendorId || undefined : undefined,
        invoiceId: incoming ? form.invoiceId || undefined : undefined,
        expenseId: !incoming ? form.expenseId || undefined : undefined,
        amount: Number(form.amount),
        method: form.method,
        accountId: form.accountId || undefined,
        date: form.date || undefined,
        reference: form.reference || undefined,
        notes: form.notes || undefined,
      });
      toast.success(incoming ? 'Receipt recorded' : 'Payment recorded');
      onSaved?.();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={incoming ? 'Record customer receipt' : 'Record vendor payment'}
      description="Select the party first — an invoice or expense is optional."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="payment-form" loading={saving}>
            {incoming ? 'Record receipt' : 'Record payment'}
          </Button>
        </>
      }
    >
      <form id="payment-form" onSubmit={submit} className="space-y-3">
        {error && (
          <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{error}</div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => changeDirection('incoming')}
            className={`flex-1 rounded border px-3 py-2 text-[12px] font-medium transition-colors ${
              incoming ? 'border-primary bg-primary/5 text-primary' : 'border-line text-muted hover:text-ink'
            }`}
          >
            Customer receipt
          </button>
          <button
            type="button"
            onClick={() => changeDirection('outgoing')}
            className={`flex-1 rounded border px-3 py-2 text-[12px] font-medium transition-colors ${
              !incoming ? 'border-primary bg-primary/5 text-primary' : 'border-line text-muted hover:text-ink'
            }`}
          >
            Vendor payment
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {incoming ? (
            <Select
              label="Customer / client"
              required
              value={form.clientId}
              onChange={changeClient}
              placeholder={loading ? 'Loading customers...' : 'Select customer'}
              options={clients.map((client) => ({ value: client._id, label: client.name }))}
            />
          ) : (
            <Select
              label="Vendor"
              required
              value={form.vendorId}
              onChange={set('vendorId')}
              placeholder={loading ? 'Loading vendors...' : 'Select vendor'}
              options={vendors.map((vendor) => ({ value: vendor._id, label: vendor.name }))}
            />
          )}

          {incoming ? (
            <Select
              label="Invoice (optional)"
              value={form.invoiceId}
              onChange={selectInvoice}
              placeholder={loading ? 'Loading invoices...' : 'Apply to an invoice'}
              options={invoiceOptions.map((inv) => ({
                value: inv._id,
                label: `${inv.invoiceNumber} · ${formatCurrency(inv.balance)}`,
              }))}
            />
          ) : (
            <Select
              label="Expense (optional)"
              value={form.expenseId}
              onChange={set('expenseId')}
              placeholder={loading ? 'Loading expenses...' : 'Apply to an expense'}
              options={expenseOptions.map((exp) => ({
                value: exp._id,
                label: `${exp.expenseNumber} · ${formatCurrency(exp.total)}`,
              }))}
            />
          )}

          <Input
            label="Amount"
            type="number"
            min="0.01"
            step="0.01"
            required
            value={form.amount}
            onChange={set('amount')}
          />
          <Input label="Date" type="date" value={form.date} onChange={set('date')} />
          <Select label="Method" value={form.method} onChange={set('method')} options={METHOD_OPTIONS} />
          <Select
            label={incoming ? 'Deposit to' : 'Pay from'}
            value={form.accountId}
            onChange={set('accountId')}
            placeholder="Default account"
            options={accounts.map((account) => ({
              value: account._id,
              label: `${account.name}${account.bankName ? ` · ${account.bankName}` : ''}`,
            }))}
          />
          <Input
            label="Reference"
            value={form.reference}
            onChange={set('reference')}
            placeholder="Cheque no, transaction ID"
            className="col-span-2"
          />
          <Field label="Notes" className="col-span-2">
            <Textarea rows={2} value={form.notes} onChange={set('notes')} />
          </Field>
        </div>

        {selected && incoming && (
          <div className="rounded border border-line bg-subtle px-3 py-2 text-[12px] text-muted">
            <div className="flex justify-between">
              <span>{selected.invoiceNumber}</span>
              <span>Balance {formatCurrency(selected.balance)}</span>
            </div>
            {selected.clientId?.name && <p className="mt-0.5 text-ink">{selected.clientId.name}</p>}
          </div>
        )}
      </form>
    </Modal>
  );
}
