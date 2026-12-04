import { useEffect, useState } from 'react';
import api from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import { Card, LoadingState } from '../../components/ui/Misc';
import DataTable from '../../components/DataTable';
import DateRangeFilter from '../../components/DateRangeFilter';
import { formatCurrency } from '../../lib/format';

const today = () => new Date().toISOString().slice(0, 10);
const startOfYear = () => `${new Date().getFullYear()}-01-01`;

export default function TrialBalance() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(startOfYear());
  const [endDate, setEndDate] = useState(today());

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/accounting/reports/trial-balance', { params: { startDate, endDate } })
      .then(({ data }) => {
        if (!active) return;
        setRows(data.data.rows || []);
        setSummary({
          totalDebit: data.data.totalDebit,
          totalCredit: data.data.totalCredit,
          balanced: data.data.balanced,
        });
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [startDate, endDate]);

  const visible = rows.filter((row) => Number(row.debit) !== 0 || Number(row.credit) !== 0);

  const columns = [
    { key: 'code', label: 'Code', render: (row) => <span className="font-mono text-[12px] text-muted">{row.code}</span> },
    { key: 'name', label: 'Account' },
    { key: 'type', label: 'Type', render: (row) => <span className="capitalize">{row.type}</span> },
    { key: 'debit', label: 'Debit', align: 'right', render: (row) => (Number(row.debit) ? formatCurrency(row.debit) : '—') },
    { key: 'credit', label: 'Credit', align: 'right', render: (row) => (Number(row.credit) ? formatCurrency(row.credit) : '—') },
  ];

  return (
    <div>
      <PageHeader
        title="Trial Balance"
        description="Debit and credit balances across all accounts for the selected period."
        actions={
          summary ? (
            <StatusBadge
              status={summary.balanced ? 'active' : 'overdue'}
              label={summary.balanced ? 'Balanced' : 'Out of balance'}
            />
          ) : null
        }
      />

      <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Total debit</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(summary?.totalDebit || 0)}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Total credit</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(summary?.totalCredit || 0)}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Difference</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">
            {formatCurrency((summary?.totalDebit || 0) - (summary?.totalCredit || 0))}
          </p>
        </div>
      </div>

      {loading ? (
        <Card><LoadingState /></Card>
      ) : (
        <DataTable
          columns={columns}
          rows={visible}
          exportFilename="trial-balance"
          toolbar={
            <DateRangeFilter
              startDate={startDate}
              endDate={endDate}
              onStartDate={setStartDate}
              onEndDate={setEndDate}
            />
          }
          footer={
            <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[12px]">
              <span className="font-medium text-ink">Totals</span>
              <div className="flex gap-8">
                <span className="w-28 text-right font-semibold text-ink">{formatCurrency(summary?.totalDebit || 0)}</span>
                <span className="w-28 text-right font-semibold text-ink">{formatCurrency(summary?.totalCredit || 0)}</span>
              </div>
            </div>
          }
          emptyTitle="No account activity"
          emptyMessage="Post journal entries to populate the trial balance."
        />
      )}
    </div>
  );
}
