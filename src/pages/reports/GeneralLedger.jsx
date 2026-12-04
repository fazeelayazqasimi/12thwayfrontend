import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { Card, LoadingState } from '../../components/ui/Misc';
import DataTable from '../../components/DataTable';
import DateRangeFilter from '../../components/DateRangeFilter';
import { formatCurrency, formatDate } from '../../lib/format';
import { exportToCsv } from '../../lib/exportCsv';

const today = () => new Date().toISOString().slice(0, 10);
const startOfYear = () => `${new Date().getFullYear()}-01-01`;

export default function GeneralLedger() {
  const [accounts, setAccounts] = useState([]);
  const [accountId, setAccountId] = useState('');
  const [startDate, setStartDate] = useState(startOfYear());
  const [endDate, setEndDate] = useState(today());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get('/accounting/references')
      .then(({ data: res }) => {
        const list = res.data || [];
        setAccounts(list);
        if (list.length) setAccountId(list[0]._id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!accountId) return;
    let active = true;
    setLoading(true);
    api
      .get(`/accounting/reports/general-ledger/${accountId}`, { params: { startDate, endDate } })
      .then(({ data: res }) => active && setData(res.data))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [accountId, startDate, endDate]);

  const exportLedger = () => {
    if (!data) return;
    exportToCsv(`general-ledger-${data.account.code}`, [
      { key: 'date', label: 'Date', exportValue: (row) => (row.date ? new Date(row.date).toISOString().slice(0, 10) : '') },
      { key: 'entryNumber', label: 'Entry' },
      { key: 'description', label: 'Description' },
      { key: 'reference', label: 'Reference' },
      { key: 'debit', label: 'Debit' },
      { key: 'credit', label: 'Credit' },
      { key: 'balance', label: 'Balance' },
    ], data.rows);
  };

  const columns = [
    { key: 'date', label: 'Date', render: (row) => formatDate(row.date) },
    { key: 'entryNumber', label: 'Entry', render: (row) => <span className="font-mono text-[12px] text-muted">{row.entryNumber}</span> },
    { key: 'description', label: 'Description', render: (row) => row.description || '—' },
    { key: 'reference', label: 'Reference', render: (row) => row.reference || '—' },
    { key: 'debit', label: 'Debit', align: 'right', render: (row) => (Number(row.debit) ? formatCurrency(row.debit) : '—') },
    { key: 'credit', label: 'Credit', align: 'right', render: (row) => (Number(row.credit) ? formatCurrency(row.credit) : '—') },
    { key: 'balance', label: 'Balance', align: 'right', render: (row) => formatCurrency(row.balance) },
  ];

  return (
    <div>
      <PageHeader
        title="General Ledger"
        description={
          data?.account
            ? `${data.account.code} · ${data.account.name} (${data.account.type})`
            : 'Transaction detail for a single account.'
        }
        actions={
          <Button variant="secondary" icon={Download} onClick={exportLedger} disabled={!data}>
            Export
          </Button>
        }
      />

      {!accountId ? (
        <Card><LoadingState label="Loading accounts..." /></Card>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.rows || []}
          loading={loading}
          exportFilename={`general-ledger-${data?.account?.code || 'account'}`}
          showExport={false}
          toolbar={
            <>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="input h-9 w-72"
              >
                {accounts.map((account) => (
                  <option key={account._id} value={account._id}>
                    {account.code} · {account.name}
                  </option>
                ))}
              </select>
              <DateRangeFilter
                startDate={startDate}
                endDate={endDate}
                onStartDate={setStartDate}
                onEndDate={setEndDate}
              />
            </>
          }
          footer={
            data ? (
              <div className="border-t border-line">
                <div className="flex items-center justify-between px-4 py-2 text-[12px]">
                  <span className="text-muted">Opening balance</span>
                  <span className="font-medium text-ink">{formatCurrency(data.openingBalance)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-line bg-subtle px-4 py-2.5 text-[12px]">
                  <span className="font-medium text-ink">Closing balance</span>
                  <span className="font-semibold text-ink">{formatCurrency(data.closingBalance)}</span>
                </div>
              </div>
            ) : null
          }
          emptyTitle="No ledger entries"
          emptyMessage="No posted transactions for this account in the selected period."
        />
      )}
    </div>
  );
}
