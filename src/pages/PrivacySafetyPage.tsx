import {
  Camera,
  Database,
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
          How FindBack protects your photos, private answers, and conversations on
          campus.
        </p>
      </Card>

      <div className="grid-2">
        <Card>
          <div className="row">
            <Database size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Where Your Data Is Stored
            </h2>
          </div>
          <ul className="muted" style={{ margin: 0, paddingLeft: '1.2rem' }}>
            <li>
              Posts, claims, and chat messages are stored in{' '}
              <strong>Firestore</strong> so you can view them across devices.
            </li>
            <li>
              <strong>Chat is not end-to-end encrypted.</strong> Only the two
              people in a handoff chat (the finder and the approved owner) have
              access to read or send messages, and you can block or report a chat
              anytime.
            </li>
            <li>
              Never include phone numbers, emails, or student ID numbers in
              public item descriptions.
            </li>
          </ul>
        </Card>

        <Card>
          <div className="row">
            <Camera size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Photo Checks &amp; Blurring
            </h2>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Your selected photo stays on your device while it is checked and
            edited. You can blur faces, cards, or name tags before sharing, and
            hidden camera location details are removed before the final image is
            saved. Photos of ID cards or bank cards are not allowed.
          </p>
        </Card>

        <Card>
          <div className="row">
            <MessageSquareWarning size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              What Happens On-Device vs in the Cloud
            </h2>
          </div>
          <ul className="muted" style={{ margin: 0, paddingLeft: '1.2rem' }}>
            <li>
              <strong>Always on your device:</strong> checking private photos for
              sensitive info, suggesting proof questions, and scanning chat
              messages for scam signs. If your browser cannot run these checks,
              private text and unapproved photos are never sent to the cloud.
            </li>
            <li>
              <strong>In the cloud when needed:</strong> matching public item
              summaries (never private proof notes) and translating Arabic or
              Darija searches when you opt in.
            </li>
            <li>
              Every automated suggestion shows a label:{' '}
              <strong>Processed on your device</strong> or{' '}
              <strong>Processed in the cloud</strong>.
            </li>
          </ul>
        </Card>

        <Card>
          <div className="row">
            <Smartphone size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Works on Phones &amp; Any Browser
            </h2>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Posting items, browsing, searching, matching, claims, and chats work
            normally on mobile phones and every browser. When your device does not
            support built-in AI helpers, you still have the manual blur brush,
            example proof questions, and clear meetup safety reminders.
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
            <li>
              Meet during the day at a busy campus desk (library reception,
              student union, or campus security).
            </li>
            <li>
              Never pay a fee, buy gift cards, or share verification codes to get
              an item back.
            </li>
            <li>
              If anyone asks for money or acts suspicious, block and report the
              chat right away.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
