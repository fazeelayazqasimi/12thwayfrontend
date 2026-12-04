import { Search, Loader2, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';

export function Card({ children, className = '' }) {
  return <div className={`rounded border border-line bg-white ${className}`}>{children}</div>;
}

export function SectionTitle({ children, actions }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-4 py-3">
      <h2 className="text-section text-ink">{children}</h2>
      {actions}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'No records found', message, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <Icon size={26} className="text-line" />
      <p className="mt-3 text-[14px] font-medium text-ink">{title}</p>
      {message && <p className="mt-1 max-w-sm text-[12px] text-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2 px-6 py-14 text-[13px] text-muted">
      <Loader2 size={16} className="animate-spin" />
      {label}
    </div>
  );
}

export function Pagination({ page = 1, totalPages = 1, total = 0, limit = 20, onPageChange }) {
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[12px] text-muted">
      <span>
        Showing <span className="text-ink">{from}</span>–<span className="text-ink">{to}</span> of{' '}
        <span className="text-ink">{total}</span>
      </span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange?.(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-7 items-center gap-1 rounded border border-line bg-white px-2 disabled:opacity-40"
        >
          <ChevronLeft size={13} /> Prev
        </button>
        <span className="px-1">
          Page <span className="text-ink">{page}</span> of {totalPages}
        </span>
        <button
          onClick={() => onPageChange?.(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex h-7 items-center gap-1 rounded border border-line bg-white px-2 disabled:opacity-40"
        >
          Next <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}

export function Tabs({ tabs = [], active, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-line">
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className={`-mb-px border-b-2 px-3 py-2 text-[13px] font-medium transition-colors ${
              isActive
                ? 'border-primary text-primary'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search...', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input h-9 pl-8"
      />
    </div>
  );
}

export function FilterBar({ children, className = '' }) {
  return <div className={`flex flex-wrap items-center gap-2 ${className}`}>{children}</div>;
}
