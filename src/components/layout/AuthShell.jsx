export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-subtle px-4 py-10">
      <div className="w-full max-w-[420px]">
        <div className="mb-5 flex items-center gap-3">
          <img
            src="https://12thway.com/logo.png"
            alt="12thway"
            className="h-10 w-10 rounded object-contain bg-white"
            onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
          />
          <div className="hidden h-10 w-10 items-center justify-center rounded bg-primary text-[14px] font-semibold text-white">12</div>
          <div>
            <p className="text-[15px] font-semibold leading-5 text-ink">12thway</p>
            <p className="text-[11px] text-muted">Company ERP</p>
          </div>
        </div>
        <div className="rounded border border-line bg-white px-5 py-6">
          {title ? <h1 className="text-page text-ink">{title}</h1> : null}
          {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
          <div className={title || subtitle ? 'mt-5' : ''}>{children}</div>
        </div>
        <div className="mt-4 space-y-1 text-center text-[12px] text-muted">
          {footer}
          <p>
            <a href="https://12thway.com" target="_blank" rel="noreferrer" className="text-primary hover:underline">12thway.com</a>
            {' · '}
            <a href="mailto:info@12thway.com" className="text-primary hover:underline">info@12thway.com</a>
          </p>
        </div>
      </div>
    </div>
  );
}
