import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Compass } from 'lucide-react';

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
        </div>
      </header>

      <main id="main-content" className="main-container">
        {children}
      </main>

      <footer className="footer">
        FindBack — Campus Lost &amp; Found &middot; Apache-2.0 Open Source &middot;
        Firebase AI Logic Hybrid Inference
      </footer>
    </div>
  );
}
