import { Loader2 } from 'lucide-react';

const base =
  'inline-flex items-center justify-center gap-2 rounded border text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50 h-9 px-3';

const variants = {
  primary: 'border-primary bg-primary text-white hover:bg-primary-dark hover:border-primary-dark',
  secondary: 'border-line bg-white text-ink hover:bg-subtle',
  ghost: 'border-transparent bg-transparent text-muted hover:bg-subtle hover:text-ink',
  danger: 'border-danger bg-white text-danger hover:bg-red-50',
  dangerSolid: 'border-danger bg-danger text-white hover:bg-red-800',
};

const sizes = {
  sm: 'h-8 px-2.5 text-[12px]',
  md: 'h-9 px-3',
  lg: 'h-10 px-4',
};

export default function Button({
  children,
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon: Icon,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.secondary} ${sizes[size] || sizes.md} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : Icon ? <Icon size={15} /> : null}
      {children}
    </button>
  );
}
