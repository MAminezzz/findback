import {
  Camera,
  Cpu,
  Database,
  KeyRound,
  Lock,
  MessageSquareWarning,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Card } from '../components/ui';

export function PrivacySafetyPage() {
  return (
    <div className="stack">
      <Card>
        <div className="row">
          <ShieldCheck size={24} aria-hidden="true" />
          <h1 style={{ margin: 0 }}>Privacy &amp; Safety</h1>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          FindBack is designed for campus communities with strict on-device privacy
          boundaries, honest AI provenance badges, and verified handoffs.
        </p>
      </Card>

      <div className="grid-2">
        <Card>
          <div className="row">
            <Database size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Data Storage &amp; Chat Notice
            </h2>
          </div>
          <ul className="muted" style={{ margin: 0, paddingLeft: '1.2rem' }}>
            <li>
              Public posts, claims, and chat messages are stored in{' '}
              <strong>Cloud Firestore</strong> under Firebase Security Rules.
            </li>
            <li>
              <strong>Chat is not end-to-end encrypted.</strong> Only the two
              chat participants (finder and accepted claimant) can read or write
              messages via Firestore rules, and you can block or report any chat.
            </li>
            <li>
              Never store emails, phone numbers, or student IDs in public posts.
            </li>
          </ul>
        </Card>

        <Card>
          <div className="row">
            <Cpu size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Hybrid AI Policy (On-Device vs Cloud)
            </h2>
          </div>
          <ul className="muted" style={{ margin: 0, paddingLeft: '1.2rem' }}>
            <li>
              <strong>Strictly On-Device (ONLY_ON_DEVICE):</strong> photo
              sensitive-data checks, ownership question suggestions, and chat scam
              warnings. If unavailable, content is <strong>never</strong> sent to
              cloud AI.
            </li>
            <li>
              <strong>Local First (PREFER_ON_DEVICE):</strong> describing a
              user-approved blurred photo and parsing English search queries.
            </li>
            <li>
              <strong>Cloud First (PREFER_IN_CLOUD):</strong> ranking up to 20
              opposite-type public item summaries (never private{' '}
              <code className="mono">itemSecrets</code>).
            </li>
            <li>
              <strong>Cloud with Consent (ONLY_IN_CLOUD):</strong> Arabic or Darija
              search queries only after explicit opt-in.
            </li>
          </ul>
        </Card>

        <Card>
          <div className="row">
            <Camera size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              In-Memory Photo Privacy Pipeline
            </h2>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Selected photos stay in browser memory only. You run the local
            sensitive-data check, manually blur any faces, labels, or cards on a
            canvas, confirm review, and export a fresh compressed JPEG with EXIF/GPS
            metadata stripped. Photos of ID documents or bank cards are blocked.
          </p>
        </Card>

        <Card>
          <div className="row">
            <Smartphone size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Mobile &amp; Unsupported Browsers
            </h2>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            On mobile phones and browsers without Chrome Gemini Nano, cloud
            features (search, match ranking, posting, claims, and chat) continue
            to work normally, while local-only features present manual blur tools,
            manual question templates, and static chat safety tips.
          </p>
        </Card>

        <Card>
          <div className="row">
            <Lock size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Safe Campus Meetup Tips
            </h2>
          </div>
          <ul className="muted" style={{ margin: 0, paddingLeft: '1.2rem' }}>
            <li>Meet in daylight at a busy campus desk (library, student union).</li>
            <li>Never pay deposits, gift cards, or send SMS/OTP verification codes.</li>
            <li>Use Block and Report immediately if anything feels suspicious.</li>
          </ul>
        </Card>

        <Card>
          <div className="row">
            <KeyRound size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              API Key &amp; App Check Security
            </h2>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            FindBack contains zero Gemini API keys in source code. The Firebase
            web config is public client metadata restricted by HTTP referrer to{' '}
            <code className="mono">maminezzz.github.io</code> and enforced with
            Firebase App Check (<code className="mono">ReCaptchaEnterpriseProvider</code>).
          </p>
        </Card>
      </div>

      <Card>
        <div className="row">
          <MessageSquareWarning size={20} aria-hidden="true" />
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
            Always Verify Provenance Badges
          </h2>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Every AI output renders either <strong>Processed on your device</strong>{' '}
          or <strong>Processed in the cloud</strong> directly from{' '}
          <code className="mono">response.inferenceSource</code>.
        </p>
      </Card>
    </div>
  );
}
