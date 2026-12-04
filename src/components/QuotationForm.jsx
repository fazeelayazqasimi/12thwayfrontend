import { useState } from 'react';
import { Field, Input, Select, Textarea } from './ui/FormFields';
import LineItemsEditor from './LineItemsEditor';
import { computeDocumentTotals } from '../lib/totals';
import { toInputDate } from '../lib/format';

const today = () => new Date().toISOString().slice(0, 10);
const defaultValid = () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

function initial(record) {
  if (record) {
    return {
      clientId: record.clientId?._id || record.clientId || '',
      leadId: record.leadId?._id || record.leadId || '',
      issueDate: toInputDate(record.issueDate),
      validUntil: toInputDate(record.validUntil),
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
    leadId: '',
    issueDate: today(),
    validUntil: defaultValid(),
    status: 'draft',
    notes: '',
    terms: 'Quotation valid for 30 days.',
    discount: 0,
    items: [{ description: '', headId: '', subHeadId: '', quantity: 1, rate: 0, taxRate: 0 }],
  };
}

export default function QuotationForm({ record, clients = [], leads = [], onSubmit, serverError }) {
  const [form, setForm] = useState(() => initial(record));
  const [localError, setLocalError] = useState('');

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    const totals = computeDocumentTotals(form.items, form.discount);
    if (!form.clientId && !form.leadId) {
      setLocalError('Select a client or a lead for this quotation.');
      return;
    }
    if (!form.items.length || form.items.some((item) => !item.description.trim())) {
      setLocalError('Every line item needs a description.');
      return;
    }
    if (totals.total <= 0) {
      setLocalError('Quotation total must be greater than zero.');
      return;
    }
    setLocalError('');
    onSubmit({
      clientId: form.clientId || undefined,
      leadId: form.leadId || undefined,
      issueDate: form.issueDate || undefined,
      validUntil: form.validUntil || undefined,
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
    <form id="quotation-form" onSubmit={submit} className="space-y-3">
      {(serverError || localError) && (
        <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">
          {serverError || localError}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Client"
          value={form.clientId}
          onChange={set('clientId')}
          placeholder="Select client (optional)"
          options={clients.map((client) => ({ value: client._id, label: client.name }))}
        />
        <Select
          label="Lead"
          value={form.leadId}
          onChange={set('leadId')}
          placeholder="Select lead (optional)"
          options={leads.map((lead) => ({ value: lead._id, label: lead.name }))}
        />
        <Input label="Issue date" type="date" value={form.issueDate} onChange={set('issueDate')} />
        <Input label="Valid until" type="date" value={form.validUntil} onChange={set('validUntil')} />
        <Select
          label="Status"
          value={form.status}
          onChange={set('status')}
          options={[
            { value: 'draft', label: 'Draft' },
            { value: 'sent', label: 'Sent' },
            { value: 'accepted', label: 'Accepted' },
            { value: 'rejected', label: 'Rejected' },
            { value: 'expired', label: 'Expired' },
          ]}
        />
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
          <Textarea rows={2} value={form.notes} onChange={set('notes')} />
        </Field>
        <Field label="Terms">
          <Textarea rows={2} value={form.terms} onChange={set('terms')} />
        </Field>
      </div>
    </form>
  );
}
