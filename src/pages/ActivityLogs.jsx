import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import DataTable from '../components/DataTable';
import { SearchInput } from '../components/ui/Misc';
import DateRangeFilter from '../components/DateRangeFilter';
import { useToast } from '../context/ToastContext';
import { formatDateTime, humanize } from '../lib/format';
import { exportToCsv } from '../lib/exportCsv';

const MODULES = [
  'invoices', 'quotations', 'payments', 'expenses', 'payroll', 'accounting',
  'clients', 'leads', 'services', 'projects', 'tasks', 'milestones', 'documents',
  'vendors', 'assets', 'inventory', 'partners', 'investors', 'capital', 'investments',
  'reserves', 'distributions', 'users', 'roles', 'settings', 'companies',
];

const ACTIONS = ['create', 'update', 'delete', 'approve', 'reject', 'post', 'void', 'pay', 'login', 'generate', 'convert'];

export default function ActivityLogs() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [module, setModule] = useState('');
  const [action, setAction] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 25 };
      if (debouncedSearch) params.q = debouncedSearch;
      if (module) params.module = module;
      if (action) params.action = action;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const { data } = await api.get('/activity-logs', { params });
      setRows(data.data || []);
      setMeta(data.meta || null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, module, action, startDate, endDate]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const columns = [
    {
      key: 'createdAt',
      label: 'Time',
      render: (row) => <span className="text-[12px] text-muted">{formatDateTime(row.createdAt)}</span>,
    },
    {
      key: 'userName',
      label: 'User',
      render: (row) => (
        <div>
          <p className="text-[13px] text-ink">{row.userName || 'System'}</p>
          {row.userEmail && <p className="text-[11px] text-muted">{row.userEmail}</p>}
        </div>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      render: (row) => <span className="text-[12px] font-medium text-ink">{humanize(row.action)}</span>,
    },
    { key: 'module', label: 'Module', render: (row) => humanize(row.module) },
    { key: 'description', label: 'Description', render: (row) => <span className="text-[12px] text-muted">{row.description || '—'}</span> },
  ];

  const exportLogs = () => {
    exportToCsv('activity-logs', [
      { key: 'createdAt', label: 'Time', exportValue: (row) => (row.createdAt ? new Date(row.createdAt).toISOString() : '') },
      { key: 'userName', label: 'User', exportValue: (row) => row.userName || 'System' },
      { key: 'action', label: 'Action' },
      { key: 'module', label: 'Module' },
      { key: 'description', label: 'Description' },
    ], rows);
  };

  return (
    <div>
      <PageHeader
        title="Activity Logs"
        description="An audit trail of every change made across the system."
        actions={
          <Button variant="secondary" icon={Download} onClick={exportLogs} disabled={!rows.length}>
            Export
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        showExport={false}
        toolbar={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search activity..." className="w-full sm:w-56" />
            <select
              value={module}
              onChange={(e) => {
                setModule(e.target.value);
                setPage(1);
              }}
              className="input h-9 w-32"
            >
              <option value="">All modules</option>
              {MODULES.map((value) => (
                <option key={value} value={value}>{humanize(value)}</option>
              ))}
            </select>
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
              className="input h-9 w-32"
            >
              <option value="">All actions</option>
              {ACTIONS.map((value) => (
                <option key={value} value={value}>{humanize(value)}</option>
              ))}
            </select>
            <DateRangeFilter
              startDate={startDate}
              endDate={endDate}
              onStartDate={(value) => {
                setStartDate(value);
                setPage(1);
              }}
              onEndDate={(value) => {
                setEndDate(value);
                setPage(1);
              }}
            />
          </>
        }
        emptyTitle="No activity recorded"
        emptyMessage="Actions performed in the ERP will appear here."
      />
    </div>
  );
}
