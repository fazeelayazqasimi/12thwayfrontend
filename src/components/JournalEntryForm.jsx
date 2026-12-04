import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Button from './ui/Button';
import { Field, Input, Select, Textarea } from './ui/FormFields';
import { formatCurrency, toInputDate } from '../lib/format';

const blankLine = () => ({ accountId: '', description: '', debit: '', credit: '' });

function initial(record) {
  if (record) {
    return {
      date: toInputDate(record.date),
      description: record.description || '',
      reference: record.reference || '',
      notes: record.notes || '',
      status: record.status === 'draft' ? 'draft' : 'posted',
      lines: (record.lines || []).map((line) => ({
        accountId: line.accountId?._id || line.accountId || '',
        description: line.description || '',
        debit: line.debit || '',
        credit: line.credit || '',
      })),
    };
  }
  return {
    date: new Date().toISOString().slice(0, 10),
    description: '',
    reference: '',
    notes: '',
    status: 'posted',
    lines: [blankLine(), blankLine()],
  };
}

export default function JournalEntryForm({ record, accounts = [], onSubmit, serverError }) {
  const [form, setForm] = useState(() => initial(record));
  const [localError, setLocalError] = useState('');

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const updateLine = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      lines: prev.lines.map((line, i) => {
        if (i !== index) return line;
        const next = { ...line, [field]: value };
        if (field === 'debit' && value) next.credit = '';
        if (field === 'credit' && value) next.debit = '';
        return next;
      }),
    }));
  };

  const addLine = () => setForm((prev) => ({ ...prev, lines: [...prev.lines, blankLine()] }));
  const removeLine = (index) =>
    setForm((prev) => ({ ...prev, lines: prev.lines.filter((_, i) => i !== index) }));

  const totalDebit = form.lines.reduce((sum, line) => sum + Number(line.debit || 0), 0);
  const totalCredit = form.lines.reduce((sum, line) => sum + Number(line.credit || 0), 0);
  const difference = Math.round((totalDebit - totalCredit) * 100) / 100;
  const balanced = Math.abs(difference) < 0.005;

  const submit = (event) => {
    event.preventDefault();
    if (!form.description.trim()) {
      setLocalError('A description is required.');
      return;
    }
    if (form.lines.length < 2) {
      setLocalError('At least two journal lines are required.');
      return;
    }
    const invalid = form.lines.find(
      (line) => !line.accountId || (!Number(line.debit) && !Number(line.credit))
    );
    if (invalid) {
      setLocalError('Each line needs an account and either a debit or a credit.');
      return;
    }
    if (!balanced) {
      setLocalError(`Debits and credits must balance. Difference: ${formatCurrency(Math.abs(difference))}.`);
      return;
    }
    if (totalDebit <= 0) {
      setLocalError('Journal total must be greater than zero.');
      return;
    }
    setLocalError('');
    onSubmit({
      date: form.date || undefined,
      description: form.description,
      reference: form.reference || undefined,
      notes: form.notes || undefined,
      status: form.status,
      lines: form.lines.map((line) => ({
        accountId: line.accountId,
        description: line.description || undefined,
        debit: Number(line.debit || 0),
        credit: Number(line.credit || 0),
      })),
    });
  };

  return (
    <form id="journal-form" onSubmit={submit} className="space-y-3">
      {(serverError || localError) && (
        <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">
          {serverError || localError}
        </div>
      )}
      <div className="grid grid-cols-4 gap-3">
        <Input label="Date" type="date" value={form.date} onChange={set('date')} />
        <Input
          label="Description"
          required
          value={form.description}
          onChange={set('description')}
          className="col-span-2"
          placeholder="Office rent for December"
        />
        <Select
          label="Save as"
          value={form.status}
          onChange={set('status')}
          options={[
            { value: 'posted', label: 'Posted' },
            { value: 'draft', label: 'Draft' },
          ]}
        />
        <Input
          label="Reference"
          value={form.reference}
          onChange={set('reference')}
          className="col-span-2"
          placeholder="Voucher, bill or document number"
        />
      </div>

      <div className="overflow-x-auto rounded border border-line">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b border-line bg-subtle text-th text-muted">
              <th className="px-2 py-2 text-left font-medium">Account</th>
              <th className="px-2 py-2 text-left font-medium">Description</th>
              <th className="w-28 px-2 py-2 text-right font-medium">Debit</th>
              <th className="w-28 px-2 py-2 text-right font-medium">Credit</th>
              <th className="w-9 px-1 py-2" />
            </tr>
          </thead>
          <tbody>
            {form.lines.map((line, index) => (
              <tr key={index} className="border-b border-line last:border-0">
                <td className="px-2 py-1.5">
                  <select
                    value={line.accountId}
                    onChange={(e) => updateLine(index, 'accountId', e.target.value)}
                    className="input h-8 text-[12px]"
                  >
                    <option value="">Select account</option>
                    {accounts.map((account) => (
                      <option key={account._id} value={account._id}>
                        {account.code} · {account.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-1.5">
                  <input
                    value={line.description}
                    onChange={(e) => updateLine(index, 'description', e.target.value)}
                    className="input h-8 text-[12px]"
                    placeholder="Line memo"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.debit}
                    onChange={(e) => updateLine(index, 'debit', e.target.value)}
                    className="input h-8 text-right text-[12px]"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.credit}
                    onChange={(e) => updateLine(index, 'credit', e.target.value)}
                    className="input h-8 text-right text-[12px]"
                  />
                </td>
                <td className="px-1 py-1.5 text-center">
                  <button
                    type="button"
                    onClick={() => removeLine(index)}
                    className="text-muted hover:text-danger"
                    aria-label="Remove line"
                  >
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <Button type="button" size="sm" icon={Plus} onClick={addLine} disabled={form.lines.length >= 50}>
          Add line
        </Button>
        <div className="w-full max-w-[280px] space-y-1.5 text-[12px]">
          <div className="flex justify-between"><span className="text-muted">Total debit</span><span className="text-ink">{formatCurrency(totalDebit)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Total credit</span><span className="text-ink">{formatCurrency(totalCredit)}</span></div>
          <div className={`flex justify-between border-t border-line pt-1.5 ${balanced ? 'text-success' : 'text-danger'}`}>
            <span className="font-medium">{balanced ? 'Balanced' : 'Out of balance'}</span>
            <span className="font-semibold">{formatCurrency(Math.abs(difference))}</span>
          </div>
        </div>
      </div>

      <Field label="Notes">
        <Textarea rows={2} value={form.notes} onChange={set('notes')} />
      </Field>
    </form>
  );
}
