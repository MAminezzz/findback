import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Compass, LogIn, LogOut, WifiOff } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/browse', label: 'Browse' },
  { to: '/post', label: 'Post Item' },
  { to: '/matches', label: 'Matches' },
  { to: '/my-posts', label: 'My Posts' },
  { to: '/claims', label: 'Claims' },
  { to: '/chats', label: 'Chats' },
  { to: '/diagnostics', label: 'AI Diagnostics' },
  { to: '/privacy', label: 'Privacy & Safety' },
];

export function Layout({ children }: LayoutProps) {
  const { user, loading, authError, signInWithGoogle, signOutUser, clearAuthError } =
    useAuth();
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand">
            <Compass size={22} aria-hidden="true" />
            <span>FindBack</span>
          </NavLink>

          <nav className="nav-links" aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="row">
            {loading ? (
              <span className="muted">Checking session...</span>
            ) : user ? (
              <div className="row">
                <span className="badge badge-device">
                  {user.displayName || 'Student'}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void signOutUser()}
                >
                  <LogOut size={15} aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn"
                onClick={() => void signInWithGoogle()}
              >
                <LogIn size={15} aria-hidden="true" />
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="main-container">
        {!online && (
          <div className="alert alert-warn row" style={{ marginBottom: '1rem' }}>
            <WifiOff size={18} aria-hidden="true" />
            <span>
              You are offline. Firestore sync and cloud AI require a connection;
              on-device Gemini Nano features work locally when cached.
            </span>
          </div>
        )}
        {authError && (
          <div
            className="alert alert-danger row"
            style={{ marginBottom: '1rem', justifyContent: 'space-between' }}
          >
            <span>{authError}</span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={clearAuthError}
            >
              Dismiss
            </button>
          </div>
        )}
        {children}
      </main>

      <footer className="footer">
        FindBack — Campus Lost &amp; Found &middot; Apache-2.0 Open Source &middot;
        Firebase AI Logic Hybrid Inference
      </footer>
    </div>
  );
}
