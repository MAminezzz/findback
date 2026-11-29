import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Lock,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import {
  decideClaim,
  getItemSecret,
  listClaimantClaims,
  listFinderClaims,
} from '../lib/firestore';
import type { Claim } from '../types/models';

export function ClaimsPage() {
  const { user, signInWithGoogle } = useAuth();
  const [finderClaims, setFinderClaims] = useState<Claim[]>([]);
  const [claimantClaims, setClaimantClaims] = useState<Claim[]>([]);
  const [secretsByItem, setSecretsByItem] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void Promise.all([
      listFinderClaims(user.uid),
      listClaimantClaims(user.uid),
    ])
      .then(async ([asFinder, asClaimant]) => {
        if (!active) return;
        setFinderClaims(asFinder);
        setClaimantClaims(asClaimant);

        const uniqueItemIds = Array.from(
          new Set(asFinder.map((c) => c.itemId)),
        );
        const secretEntries = await Promise.all(
          uniqueItemIds.map(async (itemId) => {
            const secret = await getItemSecret(itemId).catch(() => null);
            return [itemId, secret?.expectedDetails ?? ''] as const;
          }),
        );
        if (active) {
          setSecretsByItem(Object.fromEntries(secretEntries));
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load claims.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleDecision = async (
    claim: Claim,
    decision: 'accepted' | 'rejected',
  ) => {
    setError(null);
    setNotice(null);
    setBusyId(claim.id);
    try {
      await decideClaim(claim, decision);
      setFinderClaims((prev) =>
        prev.map((c) => (c.id === claim.id ? { ...c, status: decision } : c)),
      );
      setNotice(
        decision === 'accepted'
          ? 'Claim accepted and private 1:1 chat opened!'
          : 'Claim rejected.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update claim.');
    } finally {
      setBusyId(null);
    }
  };

  if (!user) {
    return (
      <section className="card stack">
        <h1 style={{ margin: 0 }}>Ownership Claims</h1>
        <p className="muted" style={{ margin: 0 }}>
          Sign in with Google to review claims on items you found or track claims
          you submitted.
        </p>
        <div>
          <button
            type="button"
            className="btn"
            onClick={() => void signInWithGoogle()}
          >
            Sign in with Google
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div className="row">
          <span className="icon-medallion">
            <ClipboardList size={20} aria-hidden="true" />
          </span>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.45rem' }}>Ownership Claims</h1>
            <p className="muted" style={{ margin: 0 }}>
              Compare claimant answers against your private expected details before opening chat.
            </p>
          </div>
        </div>
        <Link to="/browse" className="btn btn-secondary">
          Browse Found Items
        </Link>
      </header>

      {error && <div className="alert alert-danger">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}
      {loading && <div className="card muted">Loading claims...</div>}

      <section className="stack">
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
          Claims on Items You Found ({finderClaims.length})
        </h2>
        {finderClaims.length === 0 ? (
          <div className="card muted">
            No claims received on your found items yet.
          </div>
        ) : (
          <div className="grid-2">
            {finderClaims.map((claim) => (
              <article key={claim.id} className="card stack">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span
                    className={
                      claim.status === 'accepted'
                        ? 'badge badge-device'
                        : claim.status === 'rejected'
                          ? 'badge badge-danger'
                          : 'badge badge-warn'
                    }
                  >
                    {claim.status}
                  </span>
                  <span className="muted">From {claim.claimantName}</span>
                </div>

                <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                  <Link to={`/items/${claim.itemId}`}>{claim.itemTitle}</Link>
                </h3>

                <div className="stack" style={{ gap: '0.35rem' }}>
                  <strong>Claimant Answers:</strong>
                  {claim.answers.length === 0 ? (
                    <span className="muted">No answers provided.</span>
                  ) : (
                    claim.answers.map((ans, idx) => (
                      <div key={idx} className="alert alert-info" style={{ padding: '0.5rem 0.75rem' }}>
                        A{idx + 1}: {ans}
                      </div>
                    ))
                  )}
                </div>

                <div className="alert alert-info stack" style={{ gap: '0.25rem' }}>
                  <div className="row">
                    <Lock size={14} aria-hidden="true" />
                    <strong>Your Private Expected Details:</strong>
                  </div>
                  <span>{secretsByItem[claim.itemId] || 'None recorded.'}</span>
                </div>

                {claim.status === 'pending' ? (
                  <div className="row">
                    <button
                      type="button"
                      className="btn"
                      disabled={busyId === claim.id}
                      onClick={() => void handleDecision(claim, 'accepted')}
                    >
                      <CheckCircle2 size={15} aria-hidden="true" />
                      Accept &amp; Open Chat
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={busyId === claim.id}
                      onClick={() => void handleDecision(claim, 'rejected')}
                    >
                      <XCircle size={15} aria-hidden="true" />
                      Reject
                    </button>
                  </div>
                ) : claim.status === 'accepted' ? (
                  <div>
                    <Link to={`/chats?chatId=${claim.id}`} className="btn">
                      <MessageSquare size={15} aria-hidden="true" />
                      Open Chat
                    </Link>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="stack">
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
          Claims You Submitted ({claimantClaims.length})
        </h2>
        {claimantClaims.length === 0 ? (
          <div className="card muted">
            You have not submitted any claims yet. Browse{' '}
            <Link to="/browse">found items</Link> to claim an item.
          </div>
        ) : (
          <div className="grid-2">
            {claimantClaims.map((claim) => (
              <article key={claim.id} className="card stack">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span
                    className={
                      claim.status === 'accepted'
                        ? 'badge badge-device'
                        : claim.status === 'rejected'
                          ? 'badge badge-danger'
                          : 'badge badge-warn'
                    }
                  >
                    {claim.status}
                  </span>
                  <Link to={`/items/${claim.itemId}`}>View Item</Link>
                </div>
                <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                  {claim.itemTitle}
                </h3>
                <div className="stack" style={{ gap: '0.25rem' }}>
                  <strong>Your Answers:</strong>
                  {claim.answers.map((ans, idx) => (
                    <span key={idx} className="muted">
                      {idx + 1}. {ans}
                    </span>
                  ))}
                </div>
                {claim.status === 'accepted' && (
                  <div>
                    <Link to={`/chats?chatId=${claim.id}`} className="btn">
                      <MessageSquare size={15} aria-hidden="true" />
                      Open Chat with Finder
                    </Link>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
