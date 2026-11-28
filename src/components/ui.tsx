import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`card stack ${className}`.trim()}>{children}</section>;
}

export function Button({
  variant = 'primary',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger';
}) {
  const variantClass =
    variant === 'secondary'
      ? 'btn btn-secondary'
      : variant === 'danger'
        ? 'btn btn-danger'
        : 'btn';
  return (
    <button className={`${variantClass} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}

export function SkeletonCard() {
  return (
    <div className="card stack" aria-hidden="true">
      <div className="skeleton skeleton-line" style={{ width: '35%' }} />
      <div className="skeleton skeleton-box" />
      <div className="skeleton skeleton-line" style={{ width: '75%' }} />
      <div className="skeleton skeleton-line" style={{ width: '55%' }} />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="card empty-state stack">
      <div className="empty-icon">{icon}</div>
      <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{title}</h2>
      <p className="muted" style={{ margin: 0, maxWidth: '48ch' }}>
        {description}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
}

export function ToastBanner({
  tone,
  children,
  onDismiss,
}: {
  tone: 'info' | 'success' | 'warn' | 'danger';
  children: ReactNode;
  onDismiss?: () => void;
}) {
  return (
    <div
      className={`alert alert-${tone} row`}
      role={tone === 'danger' ? 'alert' : 'status'}
      aria-live="polite"
      style={{ justifyContent: 'space-between' }}
    >
      <div className="row" style={{ flex: 1 }}>
        {children}
      </div>
      {onDismiss && (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onDismiss}
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
