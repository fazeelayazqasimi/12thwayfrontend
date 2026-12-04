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

export default function CashFlow() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(startOfYear());
  const [endDate, setEndDate] = useState(today());

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/accounting/reports/cash-flow', { params: { startDate, endDate } })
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
      { label: 'Opening cash', amount: data.openingCash },
      { label: 'Operating activities', amount: data.operating },
      { label: 'Investing activities', amount: data.investing },
      { label: 'Financing activities', amount: data.financing },
      { label: 'Other', amount: data.other },
      { label: 'Net change in cash', amount: data.netChange },
      { label: 'Closing cash', amount: data.closingCash },
    ];
    exportToCsv('cash-flow', [
      { key: 'label', label: 'Line item' },
      { key: 'amount', label: 'Amount' },
    ], rows);
  };

  const rows = data
    ? [
        { label: 'Opening cash', value: data.openingCash, muted: true },
        { label: 'Operating activities', value: data.operating },
        { label: 'Investing activities', value: data.investing },
        { label: 'Financing activities', value: data.financing },
        { label: 'Other activities', value: data.other },
        { label: 'Net change in cash', value: data.netChange, strong: true },
        { label: 'Closing cash', value: data.closingCash, strong: true },
      ]
    : [];

  return (
    <div>
      <PageHeader
        title="Cash Flow"
        description="Movement of cash through operating, investing and financing activities."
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
            {[
              ['Operating', data.operating],
              ['Investing', data.investing],
              ['Financing', data.financing],
              ['Net change', data.netChange],
            ].map(([label, value]) => (
              <div key={label} className="rounded border border-line bg-white px-4 py-3">
                <p className="text-[11px] text-muted">{label}</p>
                <p className={`mt-1 text-[18px] font-semibold ${Number(value) < 0 ? 'text-danger' : 'text-ink'}`}>
                  {formatCurrency(value)}
                </p>
              </div>
            ))}
          </div>

          <Card>
            <SectionTitle
              actions={
                <DateRangeFilter
                  startDate={startDate}
                  endDate={endDate}
                  onStartDate={setStartDate}
                  onEndDate={setEndDate}
                />
              }
            >
              Cash flow statement
            </SectionTitle>
            <table className="w-full">
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className={`border-b border-line last:border-0 ${row.strong ? 'bg-subtle' : ''}`}>
                    <td className={`px-4 py-2.5 text-[13px] ${row.strong ? 'font-medium text-ink' : row.muted ? 'text-muted' : 'text-ink'}`}>
                      {row.label}
                    </td>
                    <td className={`px-4 py-2.5 text-right text-[13px] ${row.strong ? 'font-semibold' : ''} ${Number(row.value) < 0 ? 'text-danger' : 'text-ink'}`}>
                      {formatCurrency(row.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-line px-4 py-2.5">
              <p className="text-[11px] text-muted">
                Operating includes invoices, payments, expenses and payroll. Investing covers asset and inventory
                activity. Financing covers capital, investments, reserve and distributions.
              </p>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
