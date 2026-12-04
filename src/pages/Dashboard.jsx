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
  Legend,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Banknote,
  CircleDollarSign,
  Landmark,
  ArrowUpRight,
} from 'lucide-react';
import api from '../lib/api';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import Button from '../components/ui/Button';
import { Card, SectionTitle, LoadingState, EmptyState } from '../components/ui/Misc';
import { formatCurrency, formatDate, humanize } from '../lib/format';

const chartTooltip = {
  contentStyle: {
    border: '1px solid #E5E7EB',
    borderRadius: 4,
    boxShadow: 'none',
    fontSize: 12,
    color: '#111827',
  },
  labelStyle: { color: '#6B7280', fontSize: 11 },
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/stats')
      .then(({ data: res }) => {
        if (active) setData(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div>
        <PageHeader title="Dashboard" description="Company performance at a glance." />
        <Card>
          <LoadingState label="Loading dashboard..." />
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <Card>
          <EmptyState title="Unable to load dashboard" message="Please refresh the page or sign in again." />
        </Card>
      </div>
    );
  }

  const { kpis, counts, charts, recentTransactions, recentProjects, upcomingTasks } = data;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Company performance, cash position and operational activity at a glance."
        actions={
          <Link to="/reports/finance">
            <Button variant="secondary" icon={ArrowUpRight}>
              Finance overview
            </Button>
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

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          ['Clients', counts.clientCount, '/clients'],
          ['Projects', counts.projectCount, '/projects'],
          ['Open invoices', counts.openInvoices, '/invoices'],
          ['Pending tasks', counts.pendingTasks, '/tasks'],
          ['Active leads', counts.leadCount, '/leads'],
          ['Employees', counts.employeeCount, '/employees'],
        ].map(([label, value, to]) => (
          <Link key={label} to={to} className="rounded border border-line bg-white px-3 py-2 hover:bg-subtle">
            <p className="text-[11px] text-muted">{label}</p>
            <p className="mt-0.5 text-[18px] font-semibold text-ink">{value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <SectionTitle
            actions={
              <div className="flex items-center gap-3 text-[11px] text-muted">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-primary" />Revenue</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[#94A3B8]" />Expenses</span>
              </div>
            }
          >
            Revenue vs expenses
          </SectionTitle>
          <div className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={charts.monthly} barGap={4}>
                <CartesianGrid stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                />
                <Tooltip {...chartTooltip} formatter={(value) => formatCurrency(value)} />
                <Bar dataKey="revenue" name="Revenue" fill="#800000" radius={[2, 2, 0, 0]} maxBarSize={26} />
                <Bar dataKey="expenses" name="Expenses" fill="#94A3B8" radius={[2, 2, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionTitle>Project status</SectionTitle>
          <div className="p-4">
            {charts.projectStatus.length === 0 ? (
              <p className="py-8 text-center text-[12px] text-muted">No projects yet.</p>
            ) : (
              <div className="space-y-3">
                {charts.projectStatus.map((item) => {
                  const total = charts.projectStatus.reduce((sum, s) => sum + s.count, 0);
                  const pct = total ? Math.round((item.count / total) * 100) : 0;
                  return (
                    <div key={item.status}>
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-ink">{humanize(item.status)}</span>
                        <span className="text-muted">{item.count}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded bg-subtle">
                        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="mt-5 border-t border-line pt-3">
              <p className="text-[11px] uppercase tracking-wide text-muted">Open items</p>
              <div className="mt-2 space-y-1.5 text-[12px]">
                <div className="flex justify-between"><span className="text-muted">Open invoices</span><span className="text-ink">{counts.openInvoices}</span></div>
                <div className="flex justify-between"><span className="text-muted">Pending tasks</span><span className="text-ink">{counts.pendingTasks}</span></div>
                <div className="flex justify-between"><span className="text-muted">Active vendors</span><span className="text-ink">{counts.vendorCount}</span></div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <SectionTitle
            actions={
              <Link to="/accounting/journal-entries" className="text-[12px] text-primary hover:underline">
                View all
              </Link>
            }
          >
            Recent transactions
          </SectionTitle>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead>
                <tr className="border-b border-line bg-subtle text-th text-muted">
                  <th className="px-4 py-2 text-left font-medium">Entry</th>
                  <th className="px-4 py-2 text-left font-medium">Description</th>
                  <th className="px-4 py-2 text-left font-medium">Date</th>
                  <th className="px-4 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.length === 0 ? (
                  <tr><td colSpan={4}><EmptyState title="No posted transactions yet" /></td></tr>
                ) : (
                  recentTransactions.map((tx) => (
                    <tr key={tx._id} className="border-b border-line last:border-0">
                      <td className="px-4 py-2.5 text-[12px] font-mono text-muted">{tx.entryNumber}</td>
                      <td className="px-4 py-2.5 text-[13px] text-ink">
                        <div className="max-w-[260px] truncate">{tx.description}</div>
                        <div className="text-[11px] capitalize text-muted">{tx.category}</div>
                      </td>
                      <td className="px-4 py-2.5 text-[12px] text-muted">{formatDate(tx.date)}</td>
                      <td className="px-4 py-2.5 text-right text-[13px] text-ink">{formatCurrency(tx.amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <SectionTitle>Upcoming tasks</SectionTitle>
          <div className="divide-y divide-line">
            {upcomingTasks.length === 0 ? (
              <EmptyState title="No open tasks" message="All tasks are complete." />
            ) : (
              upcomingTasks.map((task) => (
                <div key={task._id} className="px-4 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] text-ink">{task.title}</p>
                    <StatusBadge status={task.status} />
                  </div>
                  <p className="mt-1 text-[11px] text-muted">
                    {task.assignedTo?.name || 'Unassigned'} Â· Due {formatDate(task.dueDate)}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-3">
        <SectionTitle
          actions={
            <Link to="/projects" className="text-[12px] text-primary hover:underline">
              View projects
            </Link>
          }
        >
          Recent projects
        </SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px]">
            <thead>
              <tr className="border-b border-line bg-subtle text-th text-muted">
                <th className="px-4 py-2 text-left font-medium">Project</th>
                <th className="px-4 py-2 text-left font-medium">Client</th>
                <th className="px-4 py-2 text-left font-medium">Status</th>
                <th className="px-4 py-2 text-left font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {recentProjects.length === 0 ? (
                <tr><td colSpan={4}><EmptyState title="No projects yet" /></td></tr>
              ) : (
                recentProjects.map((project) => (
                  <tr key={project._id} className="border-b border-line last:border-0">
                    <td className="px-4 py-2.5 text-[13px] text-ink">{project.name}</td>
                    <td className="px-4 py-2.5 text-[13px] text-muted">{project.clientId?.name || 'â€”'}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={project.status} /></td>
                    <td className="px-4 py-2.5 text-[12px] text-muted">{formatDate(project.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

