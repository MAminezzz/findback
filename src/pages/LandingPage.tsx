import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Camera,
  Cloud,
  Cpu,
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
          <span className="badge badge-device" style={{ alignSelf: 'flex-start' }}>
            <Cpu size={14} aria-hidden="true" />
            Firebase AI Logic &middot; Hybrid On-Device + Cloud
          </span>

          <h1 style={{ margin: 0, fontSize: 'clamp(1.9rem, 4.2vw, 2.75rem)', lineHeight: 1.12 }}>
            Lost something?{' '}
            <span style={{ color: 'var(--primary)' }}>
              Find your way back to it.
            </span>
          </h1>

          <p className="muted" style={{ margin: 0, maxWidth: '58ch', fontSize: '1.03rem' }}>
            A calm, privacy-first lost-and-found platform built for university
            students. Inspect sensitive photos locally with Gemini Nano before
            uploading, rank matches smartly, verify true ownership, and chat
            safely to arrange a campus handoff.
          </p>

          <div className="row">
            <Link to="/browse" className="btn">
              <Search size={17} aria-hidden="true" />
              Browse Campus Items
            </Link>
            <Link to="/post" className="btn btn-secondary">
              <PlusCircle size={17} aria-hidden="true" />
              Report Lost or Found
            </Link>
            <Link to="/diagnostics" className="btn btn-secondary">
              <Activity size={17} aria-hidden="true" />
              AI Diagnostics
            </Link>
          </div>

          <div className="row muted" style={{ fontSize: '0.84rem', gap: '16px' }}>
            <span className="row" style={{ gap: '6px' }}>
              <Lock size={14} aria-hidden="true" />
              0 raw photos uploaded
            </span>
            <span className="row" style={{ gap: '6px' }}>
              <ShieldCheck size={14} aria-hidden="true" />
              Owner-only proof secrets
            </span>
            <span className="row" style={{ gap: '6px' }}>
              <MessageSquare size={14} aria-hidden="true" />
              Verified 1:1 handoff chat
            </span>
          </div>
        </div>

        <aside className="hero-showcase stack" aria-label="Hybrid AI privacy pipeline">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong style={{ fontSize: '0.96rem' }}>Hybrid AI Privacy Architecture</strong>
            <span className="badge badge-cloud">Live Provenance</span>
          </div>

          <div className="showcase-row">
            <div className="row" style={{ gap: '10px' }}>
              <span className="icon-medallion">
                <Camera size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Photo Privacy Check</div>
                <div className="muted" style={{ fontSize: '0.8rem' }}>Blocks IDs &amp; bank cards locally</div>
              </div>
            </div>
            <span className="badge badge-device">ONLY_ON_DEVICE</span>
          </div>

          <div className="showcase-row">
            <div className="row" style={{ gap: '10px' }}>
              <span className="icon-medallion">
                <GitCompare size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Match Ranking (Max 20)</div>
                <div className="muted" style={{ fontSize: '0.8rem' }}>Public fields only, ranked tiers</div>
              </div>
            </div>
            <span className="badge badge-cloud">
              <Cloud size={12} aria-hidden="true" />
              PREFER_IN_CLOUD
            </span>
          </div>

          <div className="showcase-row">
            <div className="row" style={{ gap: '10px' }}>
              <span className="icon-medallion">
                <ShieldCheck size={18} aria-hidden="true" />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Questions &amp; Scam Shield</div>
                <div className="muted" style={{ fontSize: '0.8rem' }}>Never falls back to cloud</div>
              </div>
            </div>
            <span className="badge badge-device">ONLY_ON_DEVICE</span>
          </div>

          <Link to="/privacy" className="row muted" style={{ fontSize: '0.86rem', justifyContent: 'flex-end' }}>
            Read full Privacy &amp; Safety model
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </aside>
      </section>

      <section className="stack">
        <h2 style={{ margin: 0, fontSize: '1.35rem' }}>How FindBack Works in 3 Steps</h2>
        <div className="grid-3">
          <Card className="card-interactive">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="icon-medallion">
                <Camera size={20} aria-hidden="true" />
              </span>
              <span className="badge badge-cloud">Step 1</span>
            </div>
            <h3 style={{ margin: 0, fontSize: '1.08rem' }}>Post Safely</h3>
            <p className="muted" style={{ margin: 0 }}>
              Photos stay in browser memory for an <code className="mono">ONLY_ON_DEVICE</code>{' '}
              check, manual canvas blur, and EXIF-free JPEG compression.
            </p>
          </Card>

          <Card className="card-interactive">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="icon-medallion">
                <GitCompare size={20} aria-hidden="true" />
              </span>
              <span className="badge badge-cloud">Step 2</span>
            </div>
            <h3 style={{ margin: 0, fontSize: '1.08rem' }}>Match Smartly</h3>
            <p className="muted" style={{ margin: 0 }}>
              Search in natural language or let hybrid AI rank up to 20 active
              opposite-type candidates with reasons and key differences.
            </p>
          </Card>

          <Card className="card-interactive">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="icon-medallion">
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <span className="badge badge-cloud">Step 3</span>
            </div>
            <h3 style={{ margin: 0, fontSize: '1.08rem' }}>Verify &amp; Return</h3>
            <p className="muted" style={{ margin: 0 }}>
              Claimants answer finder questions. Real-time chat opens only after
              approval, guarded by an on-device anti-scam shield.
            </p>
          </Card>
        </div>
      </section>

      <section className="grid-2">
        <Card>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Honest AI Provenance Badges</h2>
          <p className="muted" style={{ margin: 0 }}>
            Every AI action renders either <strong>Processed on your device</strong>{' '}
            or <strong>Processed in the cloud</strong> directly from{' '}
            <code className="mono">response.inferenceSource</code>. No badge is ever faked.
          </p>
        </Card>
        <Card>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Firestore Security &amp; App Check</h2>
          <p className="muted" style={{ margin: 0 }}>
            Strict deny-by-default rules isolate <code className="mono">itemSecrets</code>{' '}
            to owners, restrict claims to found items, and lock chats to the two
            participants. <Link to="/privacy">Learn more</Link>.
          </p>
        </Card>
      </section>
    </div>
  );
}
