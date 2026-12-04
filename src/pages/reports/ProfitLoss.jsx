import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { Card, SectionTitle, LoadingState } from '../../components/ui/Misc';
import DateRangeFilter from '../../components/DateRangeFilter';
import { formatCurrency } from '../../lib/format';
import { exportToCsv } from '../../lib/exportCsv';

const today = () => new Date().toISOString().slice(0, 10);
const startOfYear = () => `${new Date().getFullYear()}-01-01`;

export default function ProfitLoss() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(startOfYear());
  const [endDate, setEndDate] = useState(today());

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/accounting/reports/profit-loss', { params: { startDate, endDate } })
      .then(({ data: res }) => active && setData(res.data))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [startDate, endDate]);

  const exportReport = () => {
    if (!data) return;
    const rows = [
      ...data.revenue.map((r) => ({ section: 'Revenue', code: r.code, name: r.name, amount: r.amount })),
      { section: 'Revenue', code: '', name: 'Total revenue', amount: data.totalRevenue },
      ...data.expenses.map((r) => ({ section: 'Expenses', code: r.code, name: r.name, amount: r.amount })),
      { section: 'Expenses', code: '', name: 'Total expenses', amount: data.totalExpenses },
      { section: 'Result', code: '', name: 'Net profit', amount: data.netProfit },
    ];
    exportToCsv('profit-and-loss', [
      { key: 'section', label: 'Section' },
      { key: 'code', label: 'Code' },
      { key: 'name', label: 'Account' },
      { key: 'amount', label: 'Amount' },
    ], rows);
  };

  return (
    <div>
      <PageHeader
        title="Profit & Loss"
        description="Revenue, expenses and profitability for the selected period."
        actions={
          <Button variant="secondary" icon={Download} onClick={exportReport} disabled={!data}>
            Export
          </Button>
        }
      />

      {loading || !data ? (
        <Card><LoadingState /></Card>
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded border border-line bg-white px-4 py-3">
              <p className="text-[11px] text-muted">Total revenue</p>
              <p className="mt-1 text-[18px] font-semibold text-success">{formatCurrency(data.totalRevenue)}</p>
            </div>
            <div className="rounded border border-line bg-white px-4 py-3">
              <p className="text-[11px] text-muted">Total expenses</p>
              <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(data.totalExpenses)}</p>
            </div>
            <div className="rounded border border-line bg-white px-4 py-3">
              <p className="text-[11px] text-muted">Net profit</p>
              <p className={`mt-1 text-[18px] font-semibold ${Number(data.netProfit) >= 0 ? 'text-success' : 'text-danger'}`}>
                {formatCurrency(data.netProfit)}
              </p>
            </div>
            <div className="rounded border border-line bg-white px-4 py-3">
              <p className="text-[11px] text-muted">Net margin</p>
              <p className="mt-1 text-[18px] font-semibold text-ink">{Number(data.grossMargin || 0).toFixed(1)}%</p>
            </div>
          </div>

          <div className="mb-3 rounded border border-line bg-white px-4 py-2.5">
            <DateRangeFilter
              startDate={startDate}
              endDate={endDate}
              onStartDate={setStartDate}
              onEndDate={setEndDate}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Card>
              <SectionTitle>Revenue</SectionTitle>
              <table className="w-full">
                <tbody>
                  {data.revenue.length === 0 ? (
                    <tr><td className="px-4 py-6 text-center text-[12px] text-muted">No revenue posted.</td></tr>
                  ) : (
                    data.revenue.map((row) => (
                      <tr key={row.code} className="border-b border-line last:border-0">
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
                    <td className="px-4 py-2 text-[12px] font-medium text-ink">Total revenue</td>
                    <td className="px-4 py-2 text-right text-[13px] font-semibold text-ink">{formatCurrency(data.totalRevenue)}</td>
                  </tr>
                </tfoot>
              </table>
            </Card>

            <Card>
              <SectionTitle>Expenses</SectionTitle>
              <table className="w-full">
                <tbody>
                  {data.expenses.length === 0 ? (
                    <tr><td className="px-4 py-6 text-center text-[12px] text-muted">No expenses posted.</td></tr>
                  ) : (
                    data.expenses.map((row) => (
                      <tr key={row.code} className="border-b border-line last:border-0">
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
                    <td className="px-4 py-2 text-[12px] font-medium text-ink">Total expenses</td>
                    <td className="px-4 py-2 text-right text-[13px] font-semibold text-ink">{formatCurrency(data.totalExpenses)}</td>
                  </tr>
                </tfoot>
              </table>
            </Card>
          </div>

          <div className="mt-3 flex items-center justify-between rounded border border-line bg-white px-4 py-3">
            <p className="text-section text-ink">Net profit</p>
            <p className={`text-[18px] font-semibold ${Number(data.netProfit) >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatCurrency(data.netProfit)}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
