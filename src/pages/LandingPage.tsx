import { Link } from 'react-router-dom';
import {
  Camera,
  GitCompare,
  Lock,
  MessageSquare,
  PlusCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Card } from '../components/ui';

export function LandingPage() {
  return (
    <div className="stack" style={{ gap: '28px' }}>
      <section className="hero-shell">
        <div className="stack">
          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(1.95rem, 4.3vw, 2.8rem)',
              lineHeight: 1.12,
            }}
          >
            Lost something?{' '}
            <span style={{ color: 'var(--primary)' }}>
              Find your way back to it.
            </span>
          </h1>

          <p
            className="muted"
            style={{ margin: 0, maxWidth: '54ch', fontSize: '1.05rem' }}
          >
            Post lost or found items on campus, verify real owners safely, and
            arrange a pickup.
          </p>

          <div className="row">
            <Link to="/browse" className="btn">
              <Search size={17} aria-hidden="true" />
              Browse items
            </Link>
            <Link to="/post" className="btn btn-secondary">
              <PlusCircle size={17} aria-hidden="true" />
              Post an item
            </Link>
          </div>

          <div
            className="row muted"
            style={{ fontSize: '0.86rem', gap: '16px', paddingTop: '4px' }}
          >
            <span className="row" style={{ gap: '6px' }}>
              <Camera size={15} aria-hidden="true" />
              Your photos are checked before they are shared
            </span>
            <span className="row" style={{ gap: '6px' }}>
              <Lock size={15} aria-hidden="true" />
              Only the finder sees private proof answers
            </span>
            <span className="row" style={{ gap: '6px' }}>
              <MessageSquare size={15} aria-hidden="true" />
              Safe chat after approval
            </span>
          </div>
        </div>

        <aside className="hero-showcase stack" aria-label="How FindBack keeps students safe">
          <div className="showcase-row">
            <div className="row" style={{ gap: '10px' }}>
              <span className="icon-medallion">
                <Camera size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                  Blur sensitive details
                </div>
                <div className="muted" style={{ fontSize: '0.82rem' }}>
                  Review and blur faces or cards before posting
                </div>
              </div>
            </div>
          </div>

          <div className="showcase-row">
            <div className="row" style={{ gap: '10px' }}>
              <span className="icon-medallion">
                <ShieldCheck size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                  Verify true ownership
                </div>
                <div className="muted" style={{ fontSize: '0.82rem' }}>
                  Claimants answer quick questions set by the finder
                </div>
              </div>
            </div>
          </div>

          <div className="showcase-row">
            <div className="row" style={{ gap: '10px' }}>
              <span className="icon-medallion">
                <MessageSquare size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                  Meet up safely
                </div>
                <div className="muted" style={{ fontSize: '0.82rem' }}>
                  Private chat opens only once a claim is accepted
                </div>
              </div>
            </div>
          </div>
        </aside>
      </section>

      <section className="stack">
        <h2 style={{ margin: 0, fontSize: '1.35rem' }}>How it works</h2>
        <div className="grid-3">
          <Card className="card-interactive">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="icon-medallion">
                <Camera size={20} aria-hidden="true" />
              </span>
              <span className="badge badge-cloud">1. Post</span>
            </div>
            <h3 style={{ margin: 0, fontSize: '1.08rem' }}>Post</h3>
            <p className="muted" style={{ margin: 0 }}>
              Describe what you lost or found, pick the campus area, and blur
              any personal details in your photo.
            </p>
          </Card>

          <Card className="card-interactive">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="icon-medallion">
                <GitCompare size={20} aria-hidden="true" />
              </span>
              <span className="badge badge-cloud">2. Match</span>
            </div>
            <h3 style={{ margin: 0, fontSize: '1.08rem' }}>Match</h3>
            <p className="muted" style={{ margin: 0 }}>
              Search in plain language or view smart match suggestions from any
              item page.
            </p>
          </Card>

          <Card className="card-interactive">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="icon-medallion">
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <span className="badge badge-cloud">3. Return safely</span>
            </div>
            <h3 style={{ margin: 0, fontSize: '1.08rem' }}>Return safely</h3>
            <p className="muted" style={{ margin: 0 }}>
              Confirm ownership with quick questions, chat to pick a public
              campus spot, and mark the item returned.
            </p>
          </Card>
        </div>
      </section>
    </div>
  );
}
