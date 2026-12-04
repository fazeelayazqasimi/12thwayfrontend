export default function StatusBadge({ status, label, className = '' }) {
  const value = String(status || '').toLowerCase();
  const map = {
    active: 'bg-[#DCFCE7] text-success',
    completed: 'bg-[#DCFCE7] text-success',
    done: 'bg-[#DCFCE7] text-success',
    paid: 'bg-[#DCFCE7] text-success',
    approved: 'bg-[#DCFCE7] text-success',
    posted: 'bg-[#DCFCE7] text-success',
    won: 'bg-[#DCFCE7] text-success',
    accepted: 'bg-[#DCFCE7] text-success',
    present: 'bg-[#DCFCE7] text-success',

    pending: 'bg-[#FEF3C7] text-warning',
    draft: 'bg-[#F3F4F6] text-muted',
    todo: 'bg-[#F3F4F6] text-muted',
    planning: 'bg-[#F3F4F6] text-muted',
    new: 'bg-[#DBEAFE] text-primary',
    sent: 'bg-[#DBEAFE] text-primary',
    in_progress: 'bg-[#DBEAFE] text-primary',
    partial: 'bg-[#DBEAFE] text-primary',
    review: 'bg-[#DBEAFE] text-primary',
    contacted: 'bg-[#DBEAFE] text-primary',
    qualified: 'bg-[#DBEAFE] text-primary',
    proposal: 'bg-[#DBEAFE] text-primary',
    paid_partial: 'bg-[#DBEAFE] text-primary',
    monthly: 'bg-[#F3F4F6] text-muted',
    approved_leave: 'bg-[#DBEAFE] text-primary',

    overdue: 'bg-[#FEE2E2] text-danger',
    rejected: 'bg-[#FEE2E2] text-danger',
    lost: 'bg-[#FEE2E2] text-danger',
    void: 'bg-[#FEE2E2] text-danger',
    failed: 'bg-[#FEE2E2] text-danger',
    blocked: 'bg-[#FEE2E2] text-danger',
    absent: 'bg-[#FEE2E2] text-danger',
    terminated: 'bg-[#FEE2E2] text-danger',

    warning: 'bg-[#FEF3C7] text-warning',
    on_hold: 'bg-[#FEF3C7] text-warning',
    late: 'bg-[#FEF3C7] text-warning',
    maintenance: 'bg-[#FEF3C7] text-warning',
    suspended: 'bg-[#FEF3C7] text-warning',

    cancelled: 'bg-[#F3F4F6] text-muted',
    inactive: 'bg-[#F3F4F6] text-muted',
    discontinued: 'bg-[#F3F4F6] text-muted',
    disposed: 'bg-[#F3F4F6] text-muted',
    leave: 'bg-[#F3F4F6] text-muted',
    converted: 'bg-[#F3F4F6] text-muted',
    expired: 'bg-[#F3F4F6] text-muted',
  };

  const tone = map[value] || 'bg-[#F3F4F6] text-muted';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-medium capitalize ${tone} ${className}`}
    >
      {label || String(status || '—').replace(/_/g, ' ')}
    </span>
  );
}
