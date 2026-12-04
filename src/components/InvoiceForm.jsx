import { useState } from 'react';
import { Field, Input, Select, Textarea } from './ui/FormFields';
import LineItemsEditor from './LineItemsEditor';
import { computeDocumentTotals } from '../lib/totals';
import { toInputDate } from '../lib/format';

const today = () => new Date().toISOString().slice(0, 10);
const defaultDue = () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

function initial(record) {
  if (record) {
    return {
      clientId: record.clientId?._id || record.clientId || '',
      projectId: record.projectId?._id || record.projectId || '',
      issueDate: toInputDate(record.issueDate),
      dueDate: toInputDate(record.dueDate),
      status: record.status || 'draft',
      notes: record.notes || '',
      terms: record.terms || '',
      discount: record.discount ?? 0,
      items: (record.items || []).map((item) => ({
        description: item.description || '',
        headId: item.headId?._id || item.headId || '',
        subHeadId: item.subHeadId?._id || item.subHeadId || '',
        quantity: item.quantity ?? 1,
        rate: item.rate ?? 0,
        taxRate: item.taxRate ?? 0,
      })),
    };
  }
  return {
    clientId: '',
    projectId: '',
    issueDate: today(),
    dueDate: defaultDue(),
    status: 'draft',
    notes: '',
    terms: 'Payment due within 30 days.',
    discount: 0,
    items: [{ description: '', headId: '', subHeadId: '', quantity: 1, rate: 0, taxRate: 0 }],
  };
}

export default function InvoiceForm({ record, clients = [], projects = [], onSubmit, serverError }) {
  const [form, setForm] = useState(() => initial(record));
  const [localError, setLocalError] = useState('');

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    const totals = computeDocumentTotals(form.items, form.discount);
    if (!form.clientId) {
      setLocalError('Select a client for this invoice.');
      return;
    }
    if (!form.items.length || form.items.some((item) => !item.description.trim())) {
      setLocalError('Every line item needs a description.');
      return;
    }
    if (totals.total <= 0) {
      setLocalError('Invoice total must be greater than zero.');
      return;
    }
    setLocalError('');
    onSubmit({
      clientId: form.clientId,
      projectId: form.projectId || undefined,
      issueDate: form.issueDate || undefined,
      dueDate: form.dueDate || undefined,
      status: form.status,
      notes: form.notes || undefined,
      terms: form.terms || undefined,
      discount: Number(form.discount || 0),
      items: form.items.map((item) => ({
        description: item.description,
        headId: item.headId || undefined,
        subHeadId: item.subHeadId || undefined,
        quantity: Number(item.quantity || 0),
        rate: Number(item.rate || 0),
        taxRate: Number(item.taxRate || 0),
      })),
    });
  };

  return (
    <form id="invoice-form" onSubmit={submit} className="space-y-3">
      {(serverError || localError) && (
        <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">
          {serverError || localError}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Client"
          required
          value={form.clientId}
          onChange={set('clientId')}
          placeholder="Select client"
          options={clients.map((client) => ({ value: client._id, label: client.name }))}
        />
        <Select
          label="Project"
          value={form.projectId}
          onChange={set('projectId')}
          placeholder="Optional project"
          options={projects.map((project) => ({ value: project._id, label: project.name }))}
        />
        <Input label="Issue date" type="date" value={form.issueDate} onChange={set('issueDate')} />
        <Input label="Due date" type="date" value={form.dueDate} onChange={set('dueDate')} />
        <Select
          label="Status"
          value={form.status}
          onChange={set('status')}
          options={[
            { value: 'draft', label: 'Draft' },
            { value: 'sent', label: 'Sent (posts to ledger)' },
          ]}
        />
        <Field label="Currency">
          <input className="input" value="PKR" disabled />
        </Field>
      </div>

      <div>
        <p className="label">Line items</p>
        <LineItemsEditor
          items={form.items}
          onChange={(items) => setForm((prev) => ({ ...prev, items }))}
          discount={form.discount}
          onDiscountChange={(value) => setForm((prev) => ({ ...prev, discount: value }))}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Notes">
          <Textarea rows={2} value={form.notes} onChange={set('notes')} placeholder="Notes to the client" />
        </Field>
        <Field label="Terms">
          <Textarea rows={2} value={form.terms} onChange={set('terms')} placeholder="Payment terms" />
        </Field>
      </div>
    </form>
  );
}
