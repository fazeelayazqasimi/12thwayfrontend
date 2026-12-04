import { useCallback, useEffect, useState } from 'react';
import { Calculator, Eye, CheckCircle2, Banknote, Trash2, RefreshCw } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { Drawer, ConfirmDialog } from '../../components/ui/Modal';
import { LoadingState } from '../../components/ui/Misc';
import { Input, Textarea } from '../../components/ui/FormFields';
import DateRangeFilter from '../../components/DateRangeFilter';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, formatPercent, humanize } from '../../lib/format';

const yearStart = `${new Date().getFullYear()}-01-01`;

export default function ProfitDistribution() {
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [periodStart, setPeriodStart] = useState(yearStart);
  const [periodEnd, setPeriodEnd] = useState(new Date().toISOString().slice(0, 10));
  const [reservePercentage, setReservePercentage] = useState(40);
  const [distributablePercentage, setDistributablePercentage] = useState(60);
  const [notes, setNotes] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState({ open: false, distribution: null });
  const [confirm, setConfirm] = useState({ open: false, mode: null, distribution: null });
  const [actionLoading, setActionLoading] = useState(false);

  const canCreate = hasPermission('distributions:create');
  const canUpdate = hasPermission('distributions:update');
  const canDelete = hasPermission('distributions:delete');

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/distributions', { params: { page, limit: 20, sort: '-createdAt' } });
      setRows(data.data || []);
      setMeta(data.meta || null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const fetchPreview = useCallback(async () => {
    if (!periodStart || !periodEnd) return;
    setPreviewLoading(true);
    try {
      const { data } = await api.get('/distributions/preview', {
        params: { periodStart, periodEnd, reservePercentage, distributablePercentage },
      });
      setPreview(data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setPreview(null);
    } finally {
      setPreviewLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodStart, periodEnd, reservePercentage, distributablePercentage]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    fetchPreview();
  }, [fetchPreview]);

  const create = async () => {
    setCreating(true);
    try {
      await api.post('/distributions', {
        periodStart,
        periodEnd,
        reservePercentage: Number(reservePercentage),
        distributablePercentage: Number(distributablePercentage),
        notes: notes || undefined,
      });
      toast.success('Distribution created as draft');
      setNotes('');
      setPage(1);
      fetchList();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const runAction = async (mode, distribution) => {
    setActionLoading(true);
    try {
      if (mode === 'delete') {
        await api.delete(`/distributions/${distribution._id}`);
        toast.success('Distribution deleted');
      } else {
        await api.post(`/distributions/${distribution._id}/${mode}`);
        toast.success(mode === 'approve' ? 'Distribution approved and posted' : 'Distribution marked paid');
      }
      setConfirm({ open: false, mode: null, distribution: null });
      setDetail({ open: false, distribution: null });
      fetchList();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'distributionNumber',
      label: 'Distribution',
      render: (row) => <span className="font-mono text-[12px] font-medium text-ink">{row.distributionNumber}</span>,
    },
    {
      key: 'period',
      label: 'Period',
      render: (row) => `${formatDate(row.periodStart)} – ${formatDate(row.periodEnd)}`,
      exportValue: (row) => `${row.periodStart} – ${row.periodEnd}`,
    },
    { key: 'totalNetProfit', label: 'Net profit', align: 'right', render: (row) => formatCurrency(row.totalNetProfit) },
    { key: 'reserveAmount', label: 'Reserve', align: 'right', render: (row) => formatCurrency(row.reserveAmount) },
    {
      key: 'distributableAmount',
      label: 'Distributable',
      align: 'right',
      render: (row) => <span className="font-medium text-ink">{formatCurrency(row.distributableAmount)}</span>,
    },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const rowActions = (row) => {
    const actions = [{ label: 'View breakdown', icon: Eye, onClick: () => setDetail({ open: true, distribution: row }) }];
    if (canUpdate && row.status === 'draft') {
      actions.push({
        label: 'Approve & post',
        icon: CheckCircle2,
        onClick: () => setConfirm({ open: true, mode: 'approve', distribution: row }),
      });
    }
    if (canUpdate && row.status === 'approved') {
      actions.push({
        label: 'Mark as paid',
        icon: Banknote,
        onClick: () => setConfirm({ open: true, mode: 'pay', distribution: row }),
      });
    }
    if (canDelete && row.status === 'draft') {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, mode: 'delete', distribution: row }),
      });
    }
    return actions;
  };

  const distribution = detail.distribution;
  const unallocated = Number(preview?.unallocated || 0);

  return (
    <div>
      <PageHeader
        title="Profit Distribution"
        description="Split net profit into the 40% company reserve and 60% partner distribution."
      />

      <div className="mb-4 rounded border border-line bg-white">
        <div className="flex flex-wrap items-end gap-3 border-b border-line px-4 py-3">
          <div>
            <p className="label">Period</p>
            <DateRangeFilter
              startDate={periodStart}
              endDate={periodEnd}
              onStartDate={setPeriodStart}
              onEndDate={setPeriodEnd}
            />
          </div>
          <div className="w-28">
            <Input
              label="Reserve %"
              type="number"
              min="0"
              max="100"
              value={reservePercentage}
              onChange={(e) => setReservePercentage(e.target.value)}
            />
          </div>
          <div className="w-32">
            <Input
              label="Distributable %"
              type="number"
              min="0"
              max="100"
              value={distributablePercentage}
              onChange={(e) => setDistributablePercentage(e.target.value)}
            />
          </div>
          <Button variant="secondary" icon={RefreshCw} onClick={fetchPreview} loading={previewLoading}>
            Preview
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 px-4 py-3 lg:grid-cols-4">
          <div>
            <p className="text-[11px] text-muted">Net profit</p>
            <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(preview?.netProfit || 0)}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Company reserve</p>
            <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(preview?.reserveAmount || 0)}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Partner pool</p>
            <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(preview?.distributableAmount || 0)}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Unallocated</p>
            <p className={`mt-1 text-[18px] font-semibold ${Math.abs(unallocated) > 0.005 ? 'text-warning' : 'text-success'}`}>
              {formatCurrency(unallocated)}
            </p>
          </div>
        </div>

        {preview && (
          <div className="border-t border-line px-4 py-3">
            <div className="overflow-x-auto rounded border border-line">
              <table className="w-full min-w-[480px]">
                <thead>
                  <tr className="border-b border-line bg-subtle text-th text-muted">
                    <th className="px-3 py-2 text-left font-medium">Partner</th>
                    <th className="px-3 py-2 text-right font-medium">Profit share</th>
                    <th className="px-3 py-2 text-right font-medium">Allocation</th>
                  </tr>
                </thead>
                <tbody>
                  {(preview.distributions || []).map((item) => (
                    <tr key={item.partnerId} className="border-b border-line last:border-0">
                      <td className="px-3 py-2 text-[12px] text-ink">{item.partnerName}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-muted">{formatPercent(item.percentage)}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-ink">{formatCurrency(item.amount)}</td>
                    </tr>
                  ))}
                  {(preview.distributions || []).length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-3 text-center text-[12px] text-muted">
                        No active partners configured.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1">
                <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional note for this distribution" />
              </div>
              <Button
                variant="primary"
                icon={Calculator}
                onClick={create}
                loading={creating}
                disabled={!canCreate || Number(preview.netProfit) <= 0}
              >
                Create distribution
              </Button>
            </div>
            {Math.abs(unallocated) > 0.005 && (
              <p className="mt-2 text-[11px] text-warning">
                Partner profit shares do not add up to the distributable amount. Adjust partner shares before approving.
              </p>
            )}
            {Number(preview.netProfit) <= 0 && (
              <p className="mt-2 text-[11px] text-muted">Net profit for this period is not positive, so no distribution can be created.</p>
            )}
          </div>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        rowActions={rowActions}
        onRowClick={(row) => setDetail({ open: true, distribution: row })}
        exportFilename="profit-distributions"
        emptyTitle="No distributions yet"
        emptyMessage="Preview a profitable period and create a distribution."
      />

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, mode: null, distribution: null })}
        onConfirm={() => runAction(confirm.mode, confirm.distribution)}
        loading={actionLoading}
        title={
          confirm.mode === 'delete'
            ? 'Delete distribution'
            : confirm.mode === 'approve'
            ? 'Approve distribution'
            : 'Mark distribution paid'
        }
        message={
          confirm.mode === 'delete'
            ? 'This draft distribution will be permanently deleted.'
            : confirm.mode === 'approve'
            ? 'Approval posts the reserve and partner distribution entries to the ledger.'
            : 'This marks each partner allocation as paid out.'
        }
        confirmLabel={
          confirm.mode === 'delete' ? 'Delete' : confirm.mode === 'approve' ? 'Approve' : 'Mark paid'
        }
      />

      <Drawer
        open={detail.open}
        onClose={() => setDetail({ open: false, distribution: null })}
        title={distribution ? distribution.distributionNumber : 'Distribution'}
        description={distribution ? `${formatDate(distribution.periodStart)} – ${formatDate(distribution.periodEnd)}` : ''}
        width="lg"
      >
        {distribution ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={distribution.status} />
              <span className="text-[15px] font-semibold text-ink">{formatCurrency(distribution.totalNetProfit)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-[12px]">
              <div><p className="text-muted">Reserve ({formatPercent(distribution.reservePercentage)})</p><p className="text-ink">{formatCurrency(distribution.reserveAmount)}</p></div>
              <div><p className="text-muted">Distributable ({formatPercent(distribution.distributablePercentage)})</p><p className="text-ink">{formatCurrency(distribution.distributableAmount)}</p></div>
            </div>
            <div className="overflow-x-auto rounded border border-line">
              <table className="w-full min-w-[420px]">
                <thead>
                  <tr className="border-b border-line bg-subtle text-th text-muted">
                    <th className="px-3 py-2 text-left font-medium">Partner</th>
                    <th className="px-3 py-2 text-right font-medium">Share</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                    <th className="px-3 py-2 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(distribution.distributions || []).map((item, index) => (
                    <tr key={index} className="border-b border-line last:border-0">
                      <td className="px-3 py-2 text-[12px] text-ink">{item.partnerName}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-muted">{formatPercent(item.percentage)}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-ink">{formatCurrency(item.amount)}</td>
                      <td className="px-3 py-2"><StatusBadge status={item.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {distribution.notes && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Notes</p>
                <p className="mt-1 whitespace-pre-line text-[12px] text-ink">{distribution.notes}</p>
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
