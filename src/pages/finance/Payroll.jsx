import { useCallback, useEffect, useState } from 'react';
import { Plus, Eye, CheckCircle2, Banknote, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/DataTable';
import { Modal, Drawer, ConfirmDialog } from '../../components/ui/Modal';
import { LoadingState } from '../../components/ui/Misc';
import { Input, Select } from '../../components/ui/FormFields';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, humanize } from '../../lib/format';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const currentYear = new Date().getFullYear();

export default function Payroll() {
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);

  const [genOpen, setGenOpen] = useState(false);
  const [genForm, setGenForm] = useState({ month: new Date().getMonth() + 1, year: currentYear, taxRate: 0 });
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');

  const [detail, setDetail] = useState({ open: false, payroll: null });
  const [confirm, setConfirm] = useState({ open: false, mode: null, payroll: null, ids: [] });
  const [actionLoading, setActionLoading] = useState(false);

  const canCreate = hasPermission('payroll:create');
  const canUpdate = hasPermission('payroll:update');
  const canDelete = hasPermission('payroll:delete');

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/payroll', { params: { page, limit: 20, sort: '-year,-month' } });
      setRows(data.data || []);
      setMeta(data.meta || null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const fetchSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/payroll/summary');
      setSummary(data.data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchList();
    fetchSummary();
  }, [fetchList, fetchSummary]);

  const refresh = () => {
    fetchList();
    fetchSummary();
  };

  const generate = async (event) => {
    event.preventDefault();
    setGenerating(true);
    setGenError('');
    try {
      const { data } = await api.post('/payroll/generate', {
        month: Number(genForm.month),
        year: Number(genForm.year),
        taxRate: Number(genForm.taxRate || 0),
      });
      toast.success(`Payroll ${data.data.payrollNumber} generated`);
      setGenOpen(false);
      refresh();
    } catch (error) {
      setGenError(getErrorMessage(error));
    } finally {
      setGenerating(false);
    }
  };

  const runAction = async (mode, payroll, ids = []) => {
    setActionLoading(true);
    try {
      if (mode === 'bulk-delete') {
        const { data } = await api.post('/payroll/bulk-delete', { ids });
        toast.success(`${data?.data?.deleted ?? ids.length} payroll runs deleted`);
        setSelected([]);
      } else if (mode === 'delete') {
        await api.delete(`/payroll/${payroll._id}`);
        toast.success('Payroll deleted');
      } else {
        await api.post(`/payroll/${payroll._id}/${mode}`);
        toast.success(mode === 'approve' ? 'Payroll approved and posted' : 'Payroll paid');
      }
      setConfirm({ open: false, mode: null, payroll: null, ids: [] });
      setDetail({ open: false, payroll: null });
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'payrollNumber',
      label: 'Payroll',
      render: (row) => <span className="font-mono text-[12px] font-medium text-ink">{row.payrollNumber}</span>,
    },
    {
      key: 'period',
      label: 'Period',
      render: (row) => `${MONTHS[row.month - 1]} ${row.year}`,
      exportValue: (row) => `${MONTHS[row.month - 1]} ${row.year}`,
    },
    { key: 'items', label: 'Employees', align: 'right', render: (row) => (row.items || []).length, exportValue: (row) => (row.items || []).length },
    { key: 'totalGross', label: 'Gross', align: 'right', render: (row) => formatCurrency(row.totalGross) },
    { key: 'totalDeductions', label: 'Deductions', align: 'right', render: (row) => formatCurrency(row.totalDeductions) },
    {
      key: 'totalNet',
      label: 'Net payable',
      align: 'right',
      render: (row) => <span className="font-medium text-ink">{formatCurrency(row.totalNet)}</span>,
    },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const rowActions = (row) => {
    const actions = [{ label: 'View payslips', icon: Eye, onClick: () => setDetail({ open: true, payroll: row }) }];
    if (canUpdate && row.status === 'draft') {
      actions.push({
        label: 'Approve & post',
        icon: CheckCircle2,
        onClick: () => setConfirm({ open: true, mode: 'approve', payroll: row }),
      });
    }
    if (canUpdate && row.status === 'approved') {
      actions.push({
        label: 'Mark as paid',
        icon: Banknote,
        onClick: () => setConfirm({ open: true, mode: 'pay', payroll: row }),
      });
    }
    if (canDelete && row.status === 'draft') {
      actions.push({
        label: 'Delete',
        icon: Trash2,
        danger: true,
        onClick: () => setConfirm({ open: true, mode: 'delete', payroll: row, ids: [] }),
      });
    }
    return actions;
  };

  const payroll = detail.payroll;

  return (
    <div>
      <PageHeader
        title="Payroll"
        description="Generate monthly payroll from active employees, then approve and settle."
        actions={
          canCreate ? (
            <Button variant="primary" icon={Plus} onClick={() => {
              setGenError('');
              setGenOpen(true);
            }}>
              Generate payroll
            </Button>
          ) : null
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Total gross</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(summary?.totalGross || 0)}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Total net</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(summary?.totalNet || 0)}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Payroll runs</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{summary?.count || 0}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Latest period</p>
          <p className="mt-1 text-[15px] font-semibold text-ink">
            {summary?.latest ? `${MONTHS[summary.latest.month - 1]} ${summary.latest.year}` : '—'}
          </p>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        selectable={canDelete}
        selected={selected}
        onSelectChange={setSelected}
        rowActions={rowActions}
        onRowClick={(row) => setDetail({ open: true, payroll: row })}
        exportFilename="payroll"
        toolbar={
          selected.length > 0 && canDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-muted">{selected.length} selected</span>
              <Button size="sm" variant="danger" icon={Trash2} onClick={() => setConfirm({ open: true, mode: 'bulk-delete', payroll: null, ids: selected })}>
                Delete
              </Button>
            </div>
          ) : null
        }
        emptyTitle="No payroll runs"
        emptyMessage="Generate payroll for the month to create payslips."
      />

      <Modal
        open={genOpen}
        onClose={() => !generating && setGenOpen(false)}
        title="Generate payroll"
        description="A payslip will be created for each active employee."
        footer={
          <>
            <Button variant="secondary" onClick={() => setGenOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="generate-payroll-form" loading={generating}>Generate</Button>
          </>
        }
      >
        <form id="generate-payroll-form" onSubmit={generate} className="space-y-3">
          {genError && (
            <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{genError}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Month"
              value={genForm.month}
              onChange={(e) => setGenForm((prev) => ({ ...prev, month: e.target.value }))}
              options={MONTHS.map((label, index) => ({ value: index + 1, label }))}
            />
            <Input
              label="Year"
              type="number"
              min="2000"
              max="2100"
              value={genForm.year}
              onChange={(e) => setGenForm((prev) => ({ ...prev, year: e.target.value }))}
            />
            <Input
              label="Tax rate (%)"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={genForm.taxRate}
              onChange={(e) => setGenForm((prev) => ({ ...prev, taxRate: e.target.value }))}
              className="col-span-2"
              hint="Applied to each employee's base salary."
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, mode: null, payroll: null, ids: [] })}
        onConfirm={() => runAction(confirm.mode, confirm.payroll, confirm.ids)}
        loading={actionLoading}
        title={
          confirm.mode === 'bulk-delete'
            ? 'Delete selected payroll runs'
            : confirm.mode === 'delete'
            ? 'Delete payroll'
            : confirm.mode === 'approve'
            ? 'Approve payroll'
            : 'Pay payroll'
        }
        message={
          confirm.mode === 'bulk-delete'
            ? `This will permanently delete ${confirm.ids.length} selected draft payroll runs. Non-draft runs are skipped.`
            : confirm.mode === 'delete'
            ? 'This draft payroll run will be permanently deleted.'
            : confirm.mode === 'approve'
            ? 'Approval posts salary expense and the accrued payroll liability to the ledger.'
            : 'This clears the accrued payroll liability and reduces cash or bank.'
        }
        confirmLabel={
          confirm.mode === 'delete' || confirm.mode === 'bulk-delete' ? 'Delete' : confirm.mode === 'approve' ? 'Approve' : 'Mark paid'
        }
      />

      <Drawer
        open={detail.open}
        onClose={() => setDetail({ open: false, payroll: null })}
        title={payroll ? payroll.payrollNumber : 'Payroll'}
        description={payroll ? `${MONTHS[payroll.month - 1]} ${payroll.year}` : ''}
        width="lg"
      >
        {payroll ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={payroll.status} />
              <span className="text-[12px] text-muted">
                {formatDate(payroll.periodStart)} – {formatDate(payroll.periodEnd)}
              </span>
            </div>
            <div className="overflow-x-auto rounded border border-line">
              <table className="w-full min-w-[520px]">
                <thead>
                  <tr className="border-b border-line bg-subtle text-th text-muted">
                    <th className="px-3 py-2 text-left font-medium">Employee</th>
                    <th className="px-3 py-2 text-right font-medium">Base</th>
                    <th className="px-3 py-2 text-right font-medium">Allowances</th>
                    <th className="px-3 py-2 text-right font-medium">Deductions</th>
                    <th className="px-3 py-2 text-right font-medium">Tax</th>
                    <th className="px-3 py-2 text-right font-medium">Net pay</th>
                  </tr>
                </thead>
                <tbody>
                  {(payroll.items || []).map((item, index) => (
                    <tr key={index} className="border-b border-line last:border-0">
                      <td className="px-3 py-2 text-[12px] text-ink">{item.employeeName}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-muted">{formatCurrency(item.baseSalary)}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-muted">{formatCurrency(item.allowances)}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-muted">{formatCurrency(item.deductions)}</td>
                      <td className="px-3 py-2 text-right text-[12px] text-muted">{formatCurrency(item.tax)}</td>
                      <td className="px-3 py-2 text-right text-[12px] font-medium text-ink">{formatCurrency(item.netPay)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-1.5 rounded border border-line px-3 py-2.5 text-[12px]">
              <div className="flex justify-between"><span className="text-muted">Total gross</span><span className="text-ink">{formatCurrency(payroll.totalGross)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Total deductions</span><span className="text-ink">{formatCurrency(payroll.totalDeductions)}</span></div>
              <div className="flex justify-between border-t border-line pt-1.5"><span className="font-medium text-ink">Net payable</span><span className="font-semibold text-ink">{formatCurrency(payroll.totalNet)}</span></div>
            </div>
            {payroll.journalEntryId && (
              <p className="rounded border border-line bg-subtle px-3 py-2 text-[11px] text-muted">Posted to the general ledger.</p>
            )}
          </div>
        ) : (
          <LoadingState />
        )}
      </Drawer>
    </div>
  );
}
