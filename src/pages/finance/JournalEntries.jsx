import { useCallback, useEffect, useState } from 'react';
import { Plus, Eye, Pencil, Send, Ban, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { Modal, Drawer, ConfirmDialog } from '../../components/ui/Modal';
import { SearchInput, LoadingState } from '../../components/ui/Misc';
import DateRangeFilter from '../../components/DateRangeFilter';
import JournalEntryForm from '../../components/JournalEntryForm';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, formatDateTime, humanize } from '../../lib/format';

const STATUS_OPTIONS = ['draft', 'posted', 'void'];
const SOURCE_OPTIONS = ['manual', 'invoice', 'payment', 'expense', 'payroll', 'quotation', 'investment', 'capital', 'distribution', 'reserve', 'asset', 'inventory', 'opening'];

export default function JournalEntries() {
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [accounts, setAccounts] = useState([]);

  const [modal, setModal] = useState({ open: false, record: null });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [detail, setDetail] = useState({ open: false, entry: null });
  const [confirm, setConfirm] = useState({ open: false, mode: null, entry: null });
  const [actionLoading, setActionLoading] = useState(false);

  const canCreate = hasPermission('accounting:create');
  const canUpdate = hasPermission('accounting:update');
  const canDelete = hasPermission('accounting:delete');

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
      const params = { page, limit: 20, sort: '-date' };
      if (debouncedSearch) params.q = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      if (sourceFilter) params.source = sourceFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const { data } = await api.get('/accounting/journal-entries', { params });
      setRows(data.data || []);
      setMeta(data.meta || null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, statusFilter, sourceFilter, startDate, endDate]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    api
      .get('/accounting/chart-of-accounts', { params: { limit: 500, sort: 'code' } })
      .then(({ data }) => setAccounts(data.data || []))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setServerError('');
    setModal({ open: true, record: null });
  };

  const openEdit = (record) => {
    setServerError('');
    setModal({ open: true, record });
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      if (modal.record) {
        await api.put(`/accounting/journal-entries/${modal.record._id}`, payload);
        toast.success('Journal entry updated');
      } else {
        await api.post('/accounting/journal-entries', payload);
        toast.success('Journal entry created');
      }
      setModal({ open: false, record: null });
      fetchList();
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const runAction = async (mode, entry) => {
    setActionLoading(true);
    try {
      if (mode === 'delete') {
        await api.delete(`/accounting/journal-entries/${entry._id}`);
        toast.success('Journal entry deleted');
      } else {
        await api.post(`/accounting/journal-entries/${entry._id}/${mode}`);
        toast.success(mode === 'post' ? 'Journal entry posted' : 'Journal entry voided');
      }
      setConfirm({ open: false, mode: null, entry: null });
      setDetail({ open: false, entry: null });
      fetchList();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const view = async (entry) => {
    setDetail({ open: true, entry });
    try {
      const { data } = await api.get(`/accounting/journal-entries/${entry._id}`);
      setDetail({ open: true, entry: data.data });
    } catch {
      // ignore
    }
  };

  const columns = [
    {
      key: 'entryNumber',
      label: 'Entry',
      render: (row) => <span className="font-mono text-[12px] font-medium text-ink">{row.entryNumber}</span>,
    },
    { key: 'date', label: 'Date', render: (row) => formatDate(row.date) },
    {
      key: 'description',
      label: 'Description',
      render: (row) => (
        <div>
          <p className="text-[13px] text-ink">{row.description}</p>
          {row.reference && <p className="text-[11px] text-muted">{row.reference}</p>}
        </div>
      ),
    },
    { key: 'source', label: 'Source', render: (row) => <span className="text-[12px] text-muted">{humanize(row.source)}</span> },
    {
      key: 'totalDebit',
      label: 'Amount',
      align: 'right',
      render: (row) => <span className="font-medium text-ink">{formatCurrency(row.totalDebit)}</span>,
    },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const rowActions = (row) => {
    const actions = [{ label: 'View entry', icon: Eye, onClick: () => view(row) }];
    if (canUpdate && row.status === 'draft') {
      actions.push({ label: 'Edit', icon: Pencil, onClick: () => openEdit(row) });
      actions.push({
        label: 'Post',
        icon: Send,
        onClick: () => setConfirm({ open: true, mode: 'post', entry: row }),
      });
    }
    if (canUpdate && row.status === 'posted' && row.source === 'manual') {
      actions.push({
        label: 'Void',
        icon: Ban,
        danger: true,
        onClick: () => setConfirm({ open: true, mode: 'void', entry: row }),
      });
    }
    if (canDelete && row.status === 'draft') {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, mode: 'delete', entry: row }),
      });
    }
    return actions;
  };

  const entry = detail.entry;

  return (
    <div>
      <PageHeader
        title="Journal Entries"
        description="Manual double-entry journals and every automated posting in the books."
        actions={
          canCreate ? (
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              New journal
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        rowActions={rowActions}
        onRowClick={(row) => view(row)}
        exportFilename="journal-entries"
        toolbar={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search entries..." className="w-full sm:w-56" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input h-9 w-32"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((value) => (
                <option key={value} value={value}>{humanize(value)}</option>
              ))}
            </select>
            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setPage(1);
              }}
              className="input h-9 w-32"
            >
              <option value="">All sources</option>
              {SOURCE_OPTIONS.map((value) => (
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
        emptyTitle="No journal entries"
        emptyMessage="Post an invoice or create a manual journal to see entries here."
      />

      <Modal
        open={modal.open}
        onClose={() => !submitting && setModal({ open: false, record: null })}
        title={modal.record ? `Edit ${modal.record.entryNumber}` : 'New journal entry'}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal({ open: false, record: null })}>Cancel</Button>
            <Button variant="primary" type="submit" form="journal-form" loading={submitting}>
              {modal.record ? 'Save changes' : 'Create entry'}
            </Button>
          </>
        }
      >
        <JournalEntryForm
          key={modal.record?._id || 'new'}
          record={modal.record}
          accounts={accounts}
          onSubmit={handleSubmit}
          serverError={serverError}
        />
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, mode: null, entry: null })}
        onConfirm={() => runAction(confirm.mode, confirm.entry)}
        loading={actionLoading}
        title={
          confirm.mode === 'delete'
            ? 'Delete journal entry'
            : confirm.mode === 'post'
            ? 'Post journal entry'
            : 'Void journal entry'
        }
        message={
          confirm.mode === 'delete'
            ? 'This draft journal entry will be permanently deleted.'
            : confirm.mode === 'post'
            ? 'This will lock the entry and apply it to account balances.'
            : 'Voiding creates a reversing entry and marks this entry as void.'
        }
        confirmLabel={
          confirm.mode === 'delete' ? 'Delete' : confirm.mode === 'post' ? 'Post' : 'Void'
        }
      />

      <Drawer
        open={detail.open}
        onClose={() => setDetail({ open: false, entry: null })}
        title={entry ? entry.entryNumber : 'Journal entry'}
        description={entry ? `${humanize(entry.source)} · ${formatDate(entry.date)}` : ''}
        width="lg"
      >
        {entry ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={entry.status} />
              <span className="text-[12px] text-muted">
                {entry.postedAt ? `Posted ${formatDateTime(entry.postedAt)}` : 'Not posted'}
              </span>
            </div>
            <div className="space-y-1 text-[12px]">
              <p className="text-[13px] text-ink">{entry.description}</p>
              {entry.reference && <p className="text-muted">Reference: {entry.reference}</p>}
            </div>
            <div className="overflow-x-auto rounded border border-line">
              <table className="w-full min-w-[520px]">
                <thead>
                  <tr className="border-b border-line bg-subtle text-th text-muted">
                    <th className="px-3 py-2 text-left font-medium">Account</th>
                    <th className="px-3 py-2 text-left font-medium">Description</th>
                    <th className="px-3 py-2 text-right font-medium">Debit</th>
                    <th className="px-3 py-2 text-right font-medium">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {(entry.lines || []).map((line, index) => (
                    <tr key={index} className="border-b border-line last:border-0">
                      <td className="px-3 py-2 text-[12px] text-ink">
                        {line.accountId?.code ? `${line.accountId.code} · ${line.accountId.name}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-[12px] text-muted">{line.description || '—'}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-ink">{line.debit ? formatCurrency(line.debit) : '—'}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-ink">{line.credit ? formatCurrency(line.credit) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-line bg-subtle">
                    <td className="px-3 py-2 text-[12px] font-medium text-ink" colSpan={2}>Totals</td>
                    <td className="px-3 py-2 text-right text-[12px] font-semibold text-ink">{formatCurrency(entry.totalDebit)}</td>
                    <td className="px-3 py-2 text-right text-[12px] font-semibold text-ink">{formatCurrency(entry.totalCredit)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {entry.notes && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Notes</p>
                <p className="mt-1 whitespace-pre-line text-[12px] text-ink">{entry.notes}</p>
              </div>
            )}
          </div>
        ) : (
          <LoadingState />
        )}
      </Drawer>
    </div>
  );
}
