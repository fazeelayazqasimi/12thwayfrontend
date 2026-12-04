import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { formatCurrency, formatDate } from '../../lib/format';
import { exportToCsv } from '../../lib/exportCsv';

export default function Payables() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/accounting/reports/payables')
      .then(({ data: res }) => active && setData(res.data))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const columns = [
    {
      key: 'expenseNumber',
      label: 'Expense',
      render: (row) => <span className="font-mono text-[12px] text-ink">{row.expenseNumber}</span>,
    },
    { key: 'vendor', label: 'Vendor', render: (row) => row.vendor?.name || '—', exportValue: (row) => row.vendor?.name || '' },
    { key: 'date', label: 'Date', render: (row) => formatDate(row.date) },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'total',
      label: 'Amount',
      align: 'right',
      render: (row) => <span className="font-medium text-ink">{formatCurrency(row.total)}</span>,
    },
  ];

  const exportReport = () => {
    if (!data) return;
    exportToCsv('payables', [
      { key: 'expenseNumber', label: 'Expense' },
      { key: 'vendor', label: 'Vendor', exportValue: (row) => row.vendor?.name || '' },
      { key: 'date', label: 'Date', exportValue: (row) => (row.date ? new Date(row.date).toISOString().slice(0, 10) : '') },
      { key: 'status', label: 'Status' },
      { key: 'total', label: 'Amount' },
    ], data.rows);
  };

  return (
    <div>
      <PageHeader
        title="Payables"
        description="Approved expenses that are pending payment to vendors."
        actions={
          <Button variant="secondary" icon={Download} onClick={exportReport} disabled={!data}>
            Export
          </Button>
        }
      />

      <div className="mb-3 max-w-xs rounded border border-line bg-white px-4 py-3">
        <p className="text-[11px] text-muted">Total payable</p>
        <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(data?.total || 0)}</p>
      </div>

      <DataTable
        columns={columns}
        rows={data?.rows || []}
        loading={loading}
        showExport={false}
        emptyTitle="No outstanding payables"
        emptyMessage="Approved expenses appear here until they are paid."
      />
    </div>
  );
}
