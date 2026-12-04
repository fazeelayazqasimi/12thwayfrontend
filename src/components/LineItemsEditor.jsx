import { Plus, Trash2 } from 'lucide-react';
import Button from './ui/Button';
import HeadAccountSelect from './HeadAccountSelect';
import { formatCurrency } from '../lib/format';
import { computeDocumentTotals } from '../lib/totals';

export default function LineItemsEditor({ items, onChange, discount, onDiscountChange }) {
  const totals = computeDocumentTotals(items, discount);

  const update = (index, field, value) => {
    onChange(items.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const updateHead = (index, headId, subHeadId) => {
    onChange(items.map((item, i) => (i === index ? { ...item, headId, subHeadId } : item)));
  };

  const add = () =>
    onChange([...items, { description: '', headId: '', subHeadId: '', quantity: 1, rate: 0, taxRate: 0 }]);

  const remove = (index) => onChange(items.filter((_, i) => i !== index));

  return (
    <div>
      <div className="overflow-x-auto rounded border border-line">
        <table className="w-full min-w-[760px]">
          <thead>
            <tr className="border-b border-line bg-subtle text-th text-muted">
              <th className="px-2 py-2 text-left font-medium">Description</th>
              <th className="w-44 px-2 py-2 text-left font-medium">Head / Sub</th>
              <th className="w-20 px-2 py-2 text-right font-medium">Qty</th>
              <th className="w-28 px-2 py-2 text-right font-medium">Rate</th>
              <th className="w-20 px-2 py-2 text-right font-medium">Tax %</th>
              <th className="w-28 px-2 py-2 text-right font-medium">Amount</th>
              <th className="w-9 px-1 py-2" />
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-4 text-center text-[12px] text-muted">
                  No line items. Add at least one line.
                </td>
              </tr>
            ) : (
              items.map((item, index) => (
                <tr key={index} className="border-b border-line last:border-0">
                  <td className="px-2 py-1.5">
                    <input
                      value={item.description || ''}
                      onChange={(e) => update(index, 'description', e.target.value)}
                      placeholder="Description of work or item"
                      className="input h-8 text-[12px]"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <HeadAccountSelect
                      compact
                      allowAdd={false}
                      headId={item.headId || ''}
                      subHeadId={item.subHeadId || ''}
                      onChange={(headId, subHeadId) => updateHead(index, headId, subHeadId)}
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.quantity ?? ''}
                      onChange={(e) => update(index, 'quantity', e.target.value)}
                      className="input h-8 text-right text-[12px]"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.rate ?? ''}
                      onChange={(e) => update(index, 'rate', e.target.value)}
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
                      onChange={(e) => update(index, 'taxRate', e.target.value)}
                      className="input h-8 text-right text-[12px]"
                    />
                  </td>
                  <td className="px-2 py-1.5 text-right text-[12px] text-ink">
                    {formatCurrency(item.amount || 0)}
                  </td>
                  <td className="px-1 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => remove(index)}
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
        <Button type="button" size="sm" icon={Plus} onClick={add} disabled={items.length >= 50}>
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
              value={discount ?? ''}
              onChange={(e) => onDiscountChange(e.target.value)}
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
  );
}
