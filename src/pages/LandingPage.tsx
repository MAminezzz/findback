import { Link } from 'react-router-dom';
import { Activity, Lock, Search, ShieldCheck } from 'lucide-react';

export function LandingPage() {
  return (
    <div className="stack">
      <section className="card stack">
        <span className="badge badge-device" style={{ alignSelf: 'flex-start' }}>
          Privacy-First Campus Lost &amp; Found
        </span>
        <h1 style={{ margin: 0, fontSize: '2rem', lineHeight: 1.2 }}>
          Lost something? Find your way back to it.
        </h1>
        <p className="muted" style={{ margin: 0, maxWidth: '65ch' }}>
          FindBack helps university students report lost or found items, protect
          sensitive details on-device with Gemini Nano before any upload, verify
          real ownership with finder questions, and coordinate safe handoffs.
        </p>
        <div className="row">
          <Link to="/diagnostics" className="btn">
            <Activity size={16} aria-hidden="true" />
            Open AI Diagnostics
          </Link>
          <Link to="/browse" className="btn btn-secondary">
            <Search size={16} aria-hidden="true" />
            Browse Campus Items
          </Link>
        </div>
      </section>

      <div className="grid-2">
        <div className="card stack">
          <div className="row">
            <Lock size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>On-Device Sensitive Data Shield</h2>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Photos are checked locally in your browser using <code className="mono">ONLY_ON_DEVICE</code>{' '}
            inference and blurred manually before anything leaves your computer.
          </p>
        </div>
        <div className="card stack">
          <div className="row">
            <ShieldCheck size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Verified Ownership Claims</h2>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Finders set verification questions and keep unique details private. Real-time
            chat opens only after the finder accepts a claim.
          </p>
        </div>
      </div>
    </div>
  );
}
