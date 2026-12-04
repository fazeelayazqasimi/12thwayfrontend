import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp, TrendingDown, Banknote, Wallet, CircleDollarSign, Landmark } from 'lucide-react';
import api from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import { Card, SectionTitle, LoadingState } from '../../components/ui/Misc';
import { formatCurrency, formatDate } from '../../lib/format';

const tooltipStyle = {
  contentStyle: {
    border: '1px solid #E5E7EB',
    borderRadius: 4,
    boxShadow: 'none',
    fontSize: 12,
  },
};

const startOfYear = () => `${new Date().getFullYear()}-01-01`;
const today = () => new Date().toISOString().slice(0, 10);

export default function FinanceOverview() {
  const [stats, setStats] = useState(null);
  const [cashFlow, setCashFlow] = useState(null);
  const [pnl, setPnl] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.get('/dashboard/stats'),
      api.get('/accounting/reports/cash-flow', { params: { startDate: startOfYear(), endDate: today() } }),
      api.get('/accounting/reports/profit-loss', { params: { startDate: startOfYear(), endDate: today() } }),
    ])
      .then(([statsRes, cashRes, pnlRes]) => {
        if (!active) return;
        setStats(statsRes.data.data);
        setCashFlow(cashRes.data.data);
        setPnl(pnlRes.data.data);
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div>
        <PageHeader title="Finance Overview" />
        <Card><LoadingState /></Card>
      </div>
    );
  }

  const kpis = stats?.kpis || {};
  const margin = pnl && Number(pnl.totalRevenue) > 0
    ? ((Number(pnl.netProfit) / Number(pnl.totalRevenue)) * 100).toFixed(1)
    : '0.0';

  const flowRows = [
    ['Opening cash', cashFlow?.openingCash, ''],
    ['Operating activities', cashFlow?.operating, ''],
    ['Investing activities', cashFlow?.investing, ''],
    ['Financing activities', cashFlow?.financing, ''],
    ['Net change', cashFlow?.netChange, 'strong'],
    ['Closing cash', cashFlow?.closingCash, 'strong'],
  ];

  return (
    <div>
      <PageHeader
        title="Finance Overview"
        description={`Financial position for ${new Date().getFullYear()} to date.`}
        actions={
          <Link to="/reports/profit-loss">
            <Button variant="secondary">Open reports</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Revenue" value={formatCurrency(kpis.totalRevenue)} icon={TrendingUp} />
        <StatCard label="Expenses" value={formatCurrency(kpis.totalExpenses)} icon={TrendingDown} />
        <StatCard
          label="Net profit"
          value={formatCurrency(kpis.netProfit)}
          icon={Banknote}
          tone={kpis.netProfit >= 0 ? 'success' : 'danger'}
        />
        <StatCard label="Cash & bank" value={formatCurrency(kpis.cashBalance)} icon={Wallet} />
        <StatCard label="Receivables" value={formatCurrency(kpis.accountsReceivable)} icon={CircleDollarSign} />
        <StatCard label="Payables" value={formatCurrency(kpis.accountsPayable)} icon={Landmark} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <SectionTitle
            actions={
              <span className="text-[11px] text-muted">
                Net margin <span className="font-medium text-ink">{margin}%</span>
              </span>
            }
          >
            Monthly revenue and expenses
          </SectionTitle>
          <div className="p-3">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stats?.charts?.monthly || []} barGap={4}>
                <CartesianGrid stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                />
                <Tooltip {...tooltipStyle} formatter={(value) => formatCurrency(value)} />
                <Bar dataKey="revenue" name="Revenue" fill="#800000" radius={[2, 2, 0, 0]} maxBarSize={24} />
                <Bar dataKey="expenses" name="Expenses" fill="#94A3B8" radius={[2, 2, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionTitle>Cash flow</SectionTitle>
          <div className="px-4 py-3">
            <table className="w-full">
              <tbody>
                {flowRows.map(([label, value, style]) => (
                  <tr key={label} className={style === 'strong' ? 'border-t border-line' : ''}>
                    <td className={`py-1.5 text-[12px] ${style === 'strong' ? 'font-medium text-ink' : 'text-muted'}`}>
                      {label}
                    </td>
                    <td
                      className={`py-1.5 text-right text-[12px] ${
                        style === 'strong' ? 'font-semibold text-ink' : ''
                      } ${Number(value) < 0 ? 'text-danger' : 'text-ink'}`}
                    >
                      {formatCurrency(value || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[10px] text-muted">
              Period {formatDate(startOfYear())} â€“ {formatDate(today())}
            </p>
          </div>
        </Card>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card>
          <SectionTitle
            actions={<span className="text-[11px] text-muted">Total {formatCurrency(pnl?.totalRevenue || 0)}</span>}
          >
            Revenue accounts
          </SectionTitle>
          <div className="divide-y divide-line">
            {(pnl?.revenue || []).length === 0 ? (
              <p className="px-4 py-6 text-center text-[12px] text-muted">No revenue posted this period.</p>
            ) : (
              pnl.revenue.map((row) => (
                <div key={row.code} className="flex items-center justify-between px-4 py-2">
                  <div>
                    <p className="text-[13px] text-ink">{row.name}</p>
                    <p className="text-[10px] text-muted">{row.code}</p>
                  </div>
                  <p className="text-[13px] text-ink">{formatCurrency(row.amount)}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <SectionTitle
            actions={<span className="text-[11px] text-muted">Total {formatCurrency(pnl?.totalExpenses || 0)}</span>}
          >
            Expense accounts
          </SectionTitle>
          <div className="divide-y divide-line">
            {(pnl?.expenses || []).map((row) => (
              <div key={row.code} className="flex items-center justify-between px-4 py-2">
                <div>
                  <p className="text-[13px] text-ink">{row.name}</p>
                  <p className="text-[10px] text-muted">{row.code}</p>
                </div>
                <p className="text-[13px] text-ink">{formatCurrency(row.amount)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

