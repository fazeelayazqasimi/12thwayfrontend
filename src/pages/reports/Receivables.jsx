import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { formatCurrency, formatDate } from '../../lib/format';
import { exportToCsv } from '../../lib/exportCsv';

export default function Receivables() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/accounting/reports/receivables')
      .then(({ data: res }) => active && setData(res.data))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const buckets = data?.buckets || {};
  const bucketCards = [
    ['Current', buckets.current],
    ['1–30 days', buckets.days30],
    ['31–60 days', buckets.days60],
    ['61–90 days', buckets.days90],
    ['Over 90 days', buckets.over90],
  ];

  const columns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice',
      render: (row) => <span className="font-mono text-[12px] text-ink">{row.invoiceNumber}</span>,
    },
    {
      key: 'client',
      label: 'Client',
      render: (row) => (
        <div>
          <p className="text-[13px] text-ink">{row.client?.name || '—'}</p>
          {row.client?.companyName && <p className="text-[11px] text-muted">{row.client.companyName}</p>}
        </div>
      ),
      exportValue: (row) => row.client?.name || '',
    },
    { key: 'issueDate', label: 'Issued', render: (row) => formatDate(row.issueDate) },
    { key: 'dueDate', label: 'Due', render: (row) => formatDate(row.dueDate) },
    {
      key: 'daysOverdue',
      label: 'Overdue',
      render: (row) =>
        row.daysOverdue > 0 ? (
          <StatusBadge status="overdue" label={`${row.daysOverdue} days`} />
        ) : (
          <StatusBadge status="active" label="Current" />
        ),
      exportValue: (row) => row.daysOverdue,
    },
    { key: 'total', label: 'Total', align: 'right', render: (row) => formatCurrency(row.total) },
    { key: 'amountPaid', label: 'Paid', align: 'right', render: (row) => formatCurrency(row.amountPaid) },
    {
      key: 'balance',
      label: 'Balance',
      align: 'right',
      render: (row) => <span className="font-medium text-ink">{formatCurrency(row.balance)}</span>,
    },
  ];

  const exportReport = () => {
    if (!data) return;
    exportToCsv('receivables-aging', [
      { key: 'invoiceNumber', label: 'Invoice' },
      { key: 'client', label: 'Client', exportValue: (row) => row.client?.name || '' },
      { key: 'issueDate', label: 'Issued', exportValue: (row) => (row.issueDate ? new Date(row.issueDate).toISOString().slice(0, 10) : '') },
      { key: 'dueDate', label: 'Due', exportValue: (row) => (row.dueDate ? new Date(row.dueDate).toISOString().slice(0, 10) : '') },
      { key: 'daysOverdue', label: 'Days overdue' },
      { key: 'total', label: 'Total' },
      { key: 'amountPaid', label: 'Paid' },
      { key: 'balance', label: 'Balance' },
    ], data.rows);
  };

  return (
    <div>
      <PageHeader
        title="Receivables"
        description="Outstanding customer invoices and aging analysis."
        actions={
          <Button variant="secondary" icon={Download} onClick={exportReport} disabled={!data}>
            Export
          </Button>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Total receivable</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(data?.total || 0)}</p>
        </div>
        {bucketCards.map(([label, value]) => (
          <div key={label} className="rounded border border-line bg-white px-4 py-3">
            <p className="text-[11px] text-muted">{label}</p>
            <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(value || 0)}</p>
          </div>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={data?.rows || []}
        loading={loading}
        exportFilename="receivables-aging"
        showExport={false}
        emptyTitle="No outstanding receivables"
        emptyMessage="All customer invoices are settled."
      />
    </div>
  );
}
