export default function StatCard({ label, value, change, changeLabel, icon: Icon, tone = 'default' }) {
  const changeTone =
    change === undefined || change === null
      ? ''
      : Number(change) >= 0
        ? 'text-success'
        : 'text-danger';

  return (
    <div className="rounded border border-line bg-white px-4 py-3.5">
      <div className="flex items-center justify-between">
        <p className="text-meta font-medium text-muted">{label}</p>
        {Icon && <Icon size={15} className="text-muted" />}
      </div>
      <p
        className={`mt-2 text-[22px] font-semibold leading-7 ${
          tone === 'danger' ? 'text-danger' : tone === 'success' ? 'text-success' : 'text-ink'
        }`}
      >
        {value}
      </p>
      {(change !== undefined || changeLabel) && (
        <p className={`mt-1 text-[11px] ${changeTone}`}>
          {change !== undefined && change !== null ? `${Number(change) >= 0 ? '+' : ''}${change}%` : ''}
          {changeLabel ? ` ${changeLabel}` : ' vs previous period'}
        </p>
      )}
    </div>
  );
}
