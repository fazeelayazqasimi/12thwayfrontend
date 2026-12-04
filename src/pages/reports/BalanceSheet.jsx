import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import { Card, SectionTitle, LoadingState } from '../../components/ui/Misc';
import { formatCurrency } from '../../lib/format';
import { exportToCsv } from '../../lib/exportCsv';

const today = () => new Date().toISOString().slice(0, 10);

function Section({ title, rows, total, totalLabel }) {
  return (
    <Card>
      <SectionTitle>{title}</SectionTitle>
      <table className="w-full">
        <tbody>
          {rows.length === 0 ? (
            <tr><td className="px-4 py-5 text-center text-[12px] text-muted">No balances.</td></tr>
          ) : (
            rows.map((row) => (
              <tr key={`${row.code}-${row.name}`} className="border-b border-line last:border-0">
                <td className="px-4 py-2">
                  <p className="text-[13px] text-ink">{row.name}</p>
                  <p className="text-[10px] text-muted">{row.code}</p>
                </td>
                <td className="px-4 py-2 text-right text-[13px] text-ink">{formatCurrency(row.amount)}</td>
              </tr>
            ))
          )}
        </tbody>
        <tfoot>
          <tr className="border-t border-line bg-subtle">
            <td className="px-4 py-2 text-[12px] font-medium text-ink">{totalLabel}</td>
            <td className="px-4 py-2 text-right text-[13px] font-semibold text-ink">{formatCurrency(total)}</td>
          </tr>
        </tfoot>
      </table>
    </Card>
  );
}

export default function BalanceSheet() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [asOf, setAsOf] = useState(today());

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/accounting/reports/balance-sheet', { params: { asOf } })
      .then(({ data: res }) => active && setData(res.data))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [asOf]);

  const exportReport = () => {
    if (!data) return;
    const rows = [
      ...data.assets.map((r) => ({ section: 'Assets', code: r.code, name: r.name, amount: r.amount })),
      ...data.liabilities.map((r) => ({ section: 'Liabilities', code: r.code, name: r.name, amount: r.amount })),
      ...data.equity.map((r) => ({ section: 'Equity', code: r.code, name: r.name, amount: r.amount })),
      { section: 'Totals', code: '', name: 'Total assets', amount: data.totalAssets },
      { section: 'Totals', code: '', name: 'Total liabilities', amount: data.totalLiabilities },
      { section: 'Totals', code: '', name: 'Total equity', amount: data.totalEquity },
    ];
    exportToCsv('balance-sheet', [
      { key: 'section', label: 'Section' },
      { key: 'code', label: 'Code' },
      { key: 'name', label: 'Account' },
      { key: 'amount', label: 'Amount' },
    ], rows);
  };

  return (
    <div>
      <PageHeader
        title="Balance Sheet"
        description={data ? `Financial position as of ${new Date(asOf).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}.` : 'Financial position at a point in time.'}
        actions={
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={asOf}
              onChange={(e) => setAsOf(e.target.value)}
              className="input h-9 w-36"
              aria-label="As of date"
            />
            <Button variant="secondary" icon={Download} onClick={exportReport} disabled={!data}>
              Export
            </Button>
          </div>
        }
      />

      {loading || !data ? (
        <Card><LoadingState /></Card>
      ) : (
        <>
          <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded border border-line bg-white px-4 py-3">
              <p className="text-[11px] text-muted">Total assets</p>
              <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(data.totalAssets)}</p>
            </div>
            <div className="rounded border border-line bg-white px-4 py-3">
              <p className="text-[11px] text-muted">Liabilities + equity</p>
              <p className="mt-1 text-[18px] font-semibold text-ink">
                {formatCurrency(Number(data.totalLiabilities) + Number(data.totalEquity))}
              </p>
            </div>
            <div className="flex items-center justify-between rounded border border-line bg-white px-4 py-3">
              <div>
                <p className="text-[11px] text-muted">Accounting equation</p>
                <p className="mt-1 text-[13px] font-medium text-ink">
                  {data.balanced ? 'Balanced' : 'Out of balance'}
                </p>
              </div>
              <StatusBadge status={data.balanced ? 'active' : 'overdue'} label={data.balanced ? 'Balanced' : 'Review'} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Section title="Assets" rows={data.assets} total={data.totalAssets} totalLabel="Total assets" />
            <div className="space-y-3">
              <Section title="Liabilities" rows={data.liabilities} total={data.totalLiabilities} totalLabel="Total liabilities" />
              <Section title="Equity" rows={data.equity} total={data.totalEquity} totalLabel="Total equity" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
