import { Link } from 'react-router-dom';
import {
  Activity,
  Camera,
  Cpu,
  GitCompare,
  PlusCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Card } from '../components/ui';

export function LandingPage() {
  return (
    <div className="stack" style={{ gap: '24px' }}>
      <section className="hero-card stack">
        <span className="badge badge-device" style={{ alignSelf: 'flex-start' }}>
          <Cpu size={14} aria-hidden="true" />
          Hybrid On-Device AI &middot; Built for University Campuses
        </span>
        <h1 style={{ margin: 0, fontSize: 'clamp(1.75rem, 4vw, 2.4rem)', lineHeight: 1.15 }}>
          Lost something? Find your way back to it.
        </h1>
        <p className="muted" style={{ margin: 0, maxWidth: '64ch', fontSize: '1.02rem' }}>
          A calm, privacy-first lost-and-found platform for university students.
          Check photos locally with Gemini Nano before publishing, discover smart
          matches, verify real ownership, and coordinate safe campus handoffs.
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
      </section>

      <section className="stack">
        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>How FindBack Works in 3 Steps</h2>
        <div className="grid-3">
          <Card>
            <div className="row">
              <span className="badge badge-cloud">Step 1</span>
              <Camera size={18} aria-hidden="true" />
            </div>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Post Safely</h3>
            <p className="muted" style={{ margin: 0 }}>
              Photos stay in memory for an <code className="mono">ONLY_ON_DEVICE</code>{' '}
              privacy check and manual blur before exporting a compressed thumbnail.
            </p>
          </Card>
          <Card>
            <div className="row">
              <span className="badge badge-cloud">Step 2</span>
              <GitCompare size={18} aria-hidden="true" />
            </div>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Match Smartly</h3>
            <p className="muted" style={{ margin: 0 }}>
              Search with natural language or let hybrid AI rank up to 20 active
              opposite-type candidates with reasons and differences.
            </p>
          </Card>
          <Card>
            <div className="row">
              <span className="badge badge-cloud">Step 3</span>
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Verify &amp; Return</h3>
            <p className="muted" style={{ margin: 0 }}>
              Claimants answer the finder&apos;s questions. Real-time chat opens only
              after approval, protected by an on-device scam shield.
            </p>
          </Card>
        </div>
      </section>

      <section className="grid-2">
        <Card>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Honest AI Provenance</h2>
          <p className="muted" style={{ margin: 0 }}>
            Every AI action displays a live badge reading{' '}
            <strong>Processed on your device</strong> or{' '}
            <strong>Processed in the cloud</strong> directly from{' '}
            <code className="mono">response.inferenceSource</code>. Sensitive
            checks never fall back to the cloud.
          </p>
        </Card>
        <Card>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Privacy &amp; Ownership First</h2>
          <p className="muted" style={{ margin: 0 }}>
            Private proof notes live in owner-only <code className="mono">itemSecrets</code>.
            Chat is protected by strict participant rules, block/report controls,
            and <Link to="/privacy">transparent safety guidelines</Link>.
          </p>
        </Card>
      </section>
    </div>
  );
}
