import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ChevronDown,
  ClipboardList,
  FolderHeart,
  LogIn,
  LogOut,
  MessageSquare,
  PlusCircle,
  Search,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { FindBackLogo } from './FindBackLogo';
import { ToastBanner } from './ui';

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/browse', label: 'Browse' },
  { to: '/post', label: 'Post item' },
  { to: '/my-posts', label: 'My posts' },
  { to: '/claims', label: 'Claims' },
  { to: '/chats', label: 'Chats' },
  { to: '/privacy', label: 'Privacy' },
];

const mobileTabs = [
  { to: '/browse', label: 'Browse', icon: Search },
  { to: '/post', label: 'Post', icon: PlusCircle },
  { to: '/my-posts', label: 'My posts', icon: FolderHeart },
  { to: '/claims', label: 'Claims', icon: ClipboardList },
  { to: '/chats', label: 'Chats', icon: MessageSquare },
];

export function Layout({ children }: LayoutProps) {
  const { user, loading, authError, signInWithGoogle, signOutUser, clearAuthError } =
    useAuth();
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const userInitial = (user?.displayName || 'S').trim().charAt(0).toUpperCase();

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand">
            <FindBackLogo size={32} />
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
              <div className="user-menu-wrap" ref={menuRef}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  onClick={() => setMenuOpen((o) => !o)}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '999px',
                      background: 'var(--primary)',
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                    }}
                  >
                    {userInitial}
                  </span>
                  <span>{user.displayName || 'Student'}</span>
                  <ChevronDown size={15} aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div className="user-menu-dropdown" role="menu">
                    <Link
                      to="/my-posts"
                      role="menuitem"
                      className="menu-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      <FolderHeart size={16} aria-hidden="true" />
                      My posts
                    </Link>
                    <Link
                      to="/claims"
                      role="menuitem"
                      className="menu-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      <ClipboardList size={16} aria-hidden="true" />
                      Claims
                    </Link>
                    <Link
                      to="/chats"
                      role="menuitem"
                      className="menu-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      <MessageSquare size={16} aria-hidden="true" />
                      Chats
                    </Link>
                    <Link
                      to="/privacy"
                      role="menuitem"
                      className="menu-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      <ShieldCheck size={16} aria-hidden="true" />
                      Privacy &amp; Safety
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      className="menu-item menu-item-danger"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOutUser();
                      }}
                    >
                      <LogOut size={16} aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                )}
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
          <div style={{ marginBottom: '1rem' }}>
            <ToastBanner tone="warn">
              <WifiOff size={18} aria-hidden="true" />
              <span>
                You are offline. Reconnect to load new posts or send messages.
              </span>
            </ToastBanner>
          </div>
        )}
        {authError && (
          <div style={{ marginBottom: '1rem' }}>
            <ToastBanner tone="danger" onDismiss={clearAuthError}>
              <span>{authError}</span>
            </ToastBanner>
          </div>
        )}
        {children}
      </main>

      <nav className="mobile-tabbar" aria-label="Mobile quick navigation">
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                isActive ? 'mobile-tab active' : 'mobile-tab'
              }
            >
              <Icon size={18} aria-hidden="true" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <footer className="footer">
        FindBack &middot; Campus Lost &amp; Found &middot;{' '}
        <NavLink to="/browse">Browse</NavLink> &middot;{' '}
        <NavLink to="/post">Post item</NavLink> &middot;{' '}
        <NavLink to="/privacy">Privacy &amp; Safety</NavLink>
      </footer>
    </div>
  );
}
