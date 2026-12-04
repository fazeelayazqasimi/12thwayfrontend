export default function DateRangeFilter({ startDate, endDate, onStartDate, onEndDate, children }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="date"
        value={startDate}
        onChange={(e) => onStartDate(e.target.value)}
        className="input h-9 w-36"
        aria-label="Start date"
      />
      <span className="text-[12px] text-muted">to</span>
      <input
        type="date"
        value={endDate}
        onChange={(e) => onEndDate(e.target.value)}
        className="input h-9 w-36"
        aria-label="End date"
      />
      {children}
    </div>
  );
}
