export function Field({ label, required, error, hint, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-muted">{hint}</p>}
      {error && <p className="mt-1 text-[11px] text-danger">{error}</p>}
    </div>
  );
}

export function Input({ label, required, error, hint, className = '', ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      <input className={`input ${error ? 'border-danger' : ''}`} {...props} />
    </Field>
  );
}

export function Select({ label, required, error, hint, options = [], placeholder, className = '', children, ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      <select className={`input ${error ? 'border-danger' : ''}`} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          const value = typeof opt === 'string' ? opt : opt.value;
          const optLabel = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={value} value={value}>
              {optLabel}
            </option>
          );
        })}
        {children}
      </select>
    </Field>
  );
}

export function Textarea({ label, required, error, hint, rows = 3, className = '', ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      <textarea
        rows={rows}
        className={`input h-auto py-2 ${error ? 'border-danger' : ''}`}
        {...props}
      />
    </Field>
  );
}

export function DateInput({ label, required, error, hint, className = '', ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      <input type="date" className={`input ${error ? 'border-danger' : ''}`} {...props} />
    </Field>
  );
}

export function Checkbox({ label, className = '', ...props }) {
  return (
    <label className={`flex items-center gap-2 text-[13px] text-ink ${className}`}>
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-line text-primary focus:ring-primary"
        {...props}
      />
      {label}
    </label>
  );
}
