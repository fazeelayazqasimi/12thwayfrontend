import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Field, Input, Select, Textarea } from './ui/FormFields';
import Button from './ui/Button';
import HeadAccountSelect from './HeadAccountSelect';
import { computeDocumentTotals } from '../lib/totals';
import { formatCurrency, toInputDate } from '../lib/format';

const today = () => new Date().toISOString().slice(0, 10);

function initial(record) {
  if (record) {
    return {
      vendorId: record.vendorId?._id || record.vendorId || '',
      orderDate: toInputDate(record.orderDate),
      expectedDate: toInputDate(record.expectedDate),
      status: record.status || 'draft',
      notes: record.notes || '',
      discount: record.discount ?? 0,
      items: (record.items || []).map((item) => ({
        inventoryId: item.inventoryId?._id || item.inventoryId || '',
        headId: item.headId?._id || item.headId || '',
        subHeadId: item.subHeadId?._id || item.subHeadId || '',
        description: item.description || '',
        quantity: item.quantity ?? 1,
        unitCost: item.unitCost ?? 0,
        taxRate: item.taxRate ?? 0,
      })),
    };
  }
  return {
    vendorId: '',
    orderDate: today(),
    expectedDate: '',
    status: 'draft',
    notes: '',
    discount: 0,
    items: [{ inventoryId: '', headId: '', subHeadId: '', description: '', quantity: 1, unitCost: 0, taxRate: 0 }],
  };
}

export default function PurchaseForm({ record, vendors = [], inventory = [], onSubmit, serverError }) {
  const [form, setForm] = useState(() => initial(record));
  const [localError, setLocalError] = useState('');

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const updateItem = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }));
  };

  const selectInventory = (index, inventoryId) => {
    const product = inventory.find((item) => item._id === inventoryId);
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => {
        if (i !== index) return item;
        if (!product) return { ...item, inventoryId };
        return {
          ...item,
          inventoryId,
          headId: product.headId?._id || product.headId || '',
          subHeadId: product.subHeadId?._id || product.subHeadId || '',
          description: product.name,
          unitCost: product.unitCost ?? 0,
        };
      }),
    }));
  };

  const addLine = () =>
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { inventoryId: '', headId: '', subHeadId: '', description: '', quantity: 1, unitCost: 0, taxRate: 0 }],
    }));

  const removeLine = (index) =>
    setForm((prev) => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));

  const totals = computeDocumentTotals(
    form.items.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      rate: item.unitCost,
      taxRate: item.taxRate,
    })),
    form.discount
  );

  const submit = (event) => {
    event.preventDefault();
    if (!form.vendorId) {
      setLocalError('Select a vendor for this purchase order.');
      return;
    }
    if (!form.items.length || form.items.some((item) => !String(item.description).trim())) {
      setLocalError('Every line item needs a description.');
      return;
    }
    if (totals.total <= 0) {
      setLocalError('Purchase order total must be greater than zero.');
      return;
    }
    setLocalError('');
    onSubmit({
      vendorId: form.vendorId,
      orderDate: form.orderDate || undefined,
      expectedDate: form.expectedDate || undefined,
      status: form.status,
      notes: form.notes || undefined,
      discount: Number(form.discount || 0),
      items: form.items.map((item) => ({
        inventoryId: item.inventoryId || undefined,
        headId: item.headId || undefined,
        subHeadId: item.subHeadId || undefined,
        description: item.description,
        quantity: Number(item.quantity || 0),
        unitCost: Number(item.unitCost || 0),
        taxRate: Number(item.taxRate || 0),
      })),
    });
  };

  return (
    <form id="purchase-form" onSubmit={submit} className="space-y-3">
      {(serverError || localError) && (
        <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">
          {serverError || localError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Vendor"
          required
          value={form.vendorId}
          onChange={set('vendorId')}
          placeholder="Select vendor"
          options={vendors.map((vendor) => ({ value: vendor._id, label: vendor.name }))}
        />
        <Select
          label="Status"
          value={form.status}
          onChange={set('status')}
          options={[
            { value: 'draft', label: 'Draft' },
            { value: 'ordered', label: 'Ordered' },
          ]}
        />
        <Input label="Order date" type="date" value={form.orderDate} onChange={set('orderDate')} />
        <Input label="Expected date" type="date" value={form.expectedDate} onChange={set('expectedDate')} />
      </div>

      <div>
        <p className="label">Line items</p>
        <div className="overflow-x-auto rounded border border-line">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-line bg-subtle text-th text-muted">
                <th className="px-2 py-2 text-left font-medium">Product</th>
                <th className="w-44 px-2 py-2 text-left font-medium">Head / Sub</th>
                <th className="px-2 py-2 text-left font-medium">Description</th>
                <th className="w-20 px-2 py-2 text-right font-medium">Qty</th>
                <th className="w-28 px-2 py-2 text-right font-medium">Unit cost</th>
                <th className="w-20 px-2 py-2 text-right font-medium">Tax %</th>
                <th className="w-28 px-2 py-2 text-right font-medium">Amount</th>
                <th className="w-9 px-1 py-2" />
              </tr>
            </thead>
            <tbody>
              {form.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-4 text-center text-[12px] text-muted">
                    No line items. Add at least one line.
                  </td>
                </tr>
              ) : (
                form.items.map((item, index) => (
                  <tr key={index} className="border-b border-line last:border-0">
                    <td className="px-2 py-1.5">
                      <select
                        value={item.inventoryId || ''}
                        onChange={(event) => selectInventory(index, event.target.value)}
                        className="input h-8 text-[12px]"
                      >
                        <option value="">Free text</option>
                        {inventory.map((product) => (
                          <option key={product._id} value={product._id}>
                            {product.name} ({product.sku})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1.5">
                      <HeadAccountSelect
                        compact
                        allowAdd={false}
                        headId={item.headId || ''}
                        subHeadId={item.subHeadId || ''}
                        onChange={(headId, subHeadId) => {
                          updateItem(index, 'headId', headId);
                          updateItem(index, 'subHeadId', subHeadId);
                        }}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        value={item.description || ''}
                        onChange={(event) => updateItem(index, 'description', event.target.value)}
                        placeholder="Description"
                        className="input h-8 text-[12px]"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={item.quantity ?? ''}
                        onChange={(event) => updateItem(index, 'quantity', event.target.value)}
                        className="input h-8 text-right text-[12px]"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitCost ?? ''}
                        onChange={(event) => updateItem(index, 'unitCost', event.target.value)}
                        className="input h-8 text-right text-[12px]"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={item.taxRate ?? ''}
                        onChange={(event) => updateItem(index, 'taxRate', event.target.value)}
                        className="input h-8 text-right text-[12px]"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right text-[12px] text-ink">
                      {formatCurrency(Number(item.quantity || 0) * Number(item.unitCost || 0) * (1 + Number(item.taxRate || 0) / 100))}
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
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <Button type="button" size="sm" icon={Plus} onClick={addLine} disabled={form.items.length >= 100}>
            Add line
          </Button>
          <div className="w-full max-w-[260px] space-y-1.5 text-[12px]">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span className="text-ink">{formatCurrency(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Tax</span>
              <span className="text-ink">{formatCurrency(totals.taxTotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">Discount</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.discount ?? ''}
                onChange={(event) => setForm((prev) => ({ ...prev, discount: event.target.value }))}
                className="input h-7 w-24 text-right text-[12px]"
              />
            </div>
            <div className="flex justify-between border-t border-line pt-1.5">
              <span className="font-medium text-ink">Total</span>
              <span className="font-semibold text-ink">{formatCurrency(totals.total)}</span>
            </div>
          </div>
        </div>
      </div>

      <Field label="Notes">
        <Textarea
          rows={2}
          value={form.notes}
          onChange={set('notes')}
          placeholder="Delivery instructions or internal notes"
        />
      </Field>
    </form>
  );
}
