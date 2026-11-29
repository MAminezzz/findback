import type { ReactNode } from 'react';
import { LogIn } from 'lucide-react';

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`card stack ${className}`.trim()}>{children}</section>;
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
          className="btn btn-secondary btn-sm"
          onClick={onDismiss}
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

export function SignInGate({
  title,
  description,
  onSignIn,
}: {
  title: string;
  description: string;
  onSignIn: () => void;
}) {
  return (
    <section className="card empty-state stack">
      <div className="empty-icon">
        <LogIn size={22} aria-hidden="true" />
      </div>
      <h1 style={{ margin: 0, fontSize: '1.45rem' }}>{title}</h1>
      <p className="muted" style={{ margin: 0, maxWidth: '46ch' }}>
        {description}
      </p>
      <div>
        <button type="button" className="btn" onClick={onSignIn}>
          <LogIn size={16} aria-hidden="true" />
          Sign in to continue
        </button>
      </div>
    </section>
  );
}
