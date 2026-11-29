import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { InferenceSource } from 'firebase/ai';
import {
  AlertCircle,
  CheckCircle2,
  GitCompare,
  HelpCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import {
  getItemById,
  listItemsByOwner,
  listOppositeActiveCandidates,
} from '../lib/firestore';
import {
  formatAIError,
  rankItemMatches,
  type RankedMatch,
} from '../lib/aiTasks';
import { InferenceBadge } from '../components/InferenceBadge';
import type { Item } from '../types/models';

export function MatchesPage() {
  const { user, signInWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();
  const preselectedId = searchParams.get('itemId') ?? '';

  const [myItems, setMyItems] = useState<Item[]>([]);
  const [selectedId, setSelectedId] = useState(preselectedId);
  const [sourceItem, setSourceItem] = useState<Item | null>(null);
  const [candidates, setCandidates] = useState<Item[]>([]);
  const [ranked, setRanked] = useState<RankedMatch[]>([]);
  const [inferenceSource, setInferenceSource] = useState<
    InferenceSource | undefined
  >(undefined);
  const [aiRan, setAiRan] = useState(false);

  const [loadingList, setLoadingList] = useState(false);
  const [ranking, setRanking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void listItemsByOwner(user.uid)
      .then((items) => {
        if (!active) return;
        const activeItems = items.filter((i) => i.status === 'active');
        setMyItems(activeItems);
        if (!preselectedId && activeItems.length > 0) {
          setSelectedId(activeItems[0].id);
        }
        setLoadingList(false);
      })
      .catch(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [user, preselectedId]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    void getItemById(selectedId).then((item) => {
      if (active) setSourceItem(item);
    });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const handleFindMatches = async () => {
    if (!sourceItem) return;
    setError(null);
    setRanking(true);
    setRanked([]);
    setAiRan(false);
    try {
      const opposite = await listOppositeActiveCandidates(sourceItem.type, 20);
      const filtered = opposite.filter((c) => c.id !== sourceItem.id);
      setCandidates(filtered);

      if (filtered.length === 0) {
        setRanked([]);
        setRanking(false);
        return;
      }

      const result = await rankItemMatches(sourceItem, filtered);
      setRanked(result.matches);
      setInferenceSource(result.inferenceSource);
      setAiRan(true);
    } catch (err) {
      setError(formatAIError(err));
    } finally {
      setRanking(false);
    }
  };

  if (!user && !preselectedId) {
    return (
      <section className="card stack">
        <h1 style={{ margin: 0 }}>AI Match Suggestions</h1>
        <p className="muted" style={{ margin: 0 }}>
          Sign in with Google to compare your active lost/found posts against the
          latest opposite-type campus posts, or open a specific item and click
          &ldquo;Find AI Matches&rdquo;.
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

  const candidateMap = new Map(candidates.map((c) => [c.id, c]));

  return (
    <div className="stack">
      <section className="card stack">
        <div className="row">
          <span className="icon-medallion">
            <GitCompare size={20} aria-hidden="true" />
          </span>
          <div>
            <h1 style={{ margin: 0 }}>AI Match Suggestions</h1>
            <p className="muted" style={{ margin: 0 }}>
              Pre-filters up to 20 active opposite-type candidates, then ranks using public fields only.
            </p>
          </div>
        </div>

        <div className="alert alert-info row">
          <ShieldAlert size={18} aria-hidden="true" />
          <span>
            Private <code className="mono">itemSecrets</code> are never shared
            with match ranking. <strong>A match suggestion never proves ownership.</strong>
          </span>
        </div>

        {loadingList && <span className="muted">Loading your active items...</span>}

        {myItems.length > 0 && (
          <div className="field">
            <label htmlFor="match-source-select">Select Your Active Post</label>
            <select
              id="match-source-select"
              className="select"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {myItems.map((item) => (
                <option key={item.id} value={item.id}>
                  [{item.type.toUpperCase()}] {item.title} ({item.campusArea})
                </option>
              ))}
            </select>
          </div>
        )}

        {sourceItem && (
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="muted">
              Comparing <strong>{sourceItem.title}</strong> ({sourceItem.type})
              against active {sourceItem.type === 'lost' ? 'found' : 'lost'} posts.
            </span>
            <button
              type="button"
              className="btn"
              disabled={ranking}
              onClick={() => void handleFindMatches()}
            >
              <Sparkles size={16} aria-hidden="true" />
              {ranking ? 'Ranking Matches...' : 'Find Matches'}
            </button>
          </div>
        )}

        {!sourceItem && !loadingList && (
          <p className="muted" style={{ margin: 0 }}>
            You don&apos;t have an active post selected.{' '}
            <Link to="/post">Post an item</Link> or browse items first.
          </p>
        )}

        {aiRan && (
          <div className="row">
            <InferenceBadge source={inferenceSource} />
            <span className="muted">
              Evaluated {candidates.length} opposite-type active candidate(s).
            </span>
          </div>
        )}

        {error && <div className="alert alert-warn">{error}</div>}
      </section>

      {aiRan && ranked.length === 0 && (
        <div className="card muted">
          No candidate matches were found among the latest active opposite-type items.
        </div>
      )}

      <div className="grid-2">
        {ranked.map((match) => {
          const cand = candidateMap.get(match.itemId);
          if (!cand) return null;
          const meterClass =
            match.tier === 'strong'
              ? 'meter-fill-strong'
              : match.tier === 'possible'
                ? 'meter-fill-possible'
                : 'meter-fill-weak';
          return (
            <article key={match.itemId} className="card card-interactive stack">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span
                  className={
                    match.tier === 'strong'
                      ? 'badge badge-device'
                      : match.tier === 'possible'
                        ? 'badge badge-warn'
                        : 'badge badge-muted'
                  }
                >
                  {match.tier === 'strong' ? (
                    <CheckCircle2 size={14} aria-hidden="true" />
                  ) : match.tier === 'possible' ? (
                    <HelpCircle size={14} aria-hidden="true" />
                  ) : (
                    <AlertCircle size={14} aria-hidden="true" />
                  )}
                  {match.tier.toUpperCase()} MATCH
                </span>
                <span className="muted">{cand.date}</span>
              </div>

              <div className="meter-track" aria-label={`Match confidence: ${match.tier}`}>
                <div className={meterClass} />
              </div>

              <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
                <Link to={`/items/${cand.id}`}>{cand.title}</Link>
              </h2>
              <p className="muted" style={{ margin: 0 }}>
                {cand.campusArea} &middot; {cand.color} &middot; {cand.category}
              </p>

              <div className="alert alert-info stack" style={{ gap: '0.4rem', padding: '12px' }}>
                <div>
                  <strong>Why it may match:</strong> {match.reason}
                </div>
                <div>
                  <strong>Differences to verify:</strong> {match.differences}
                </div>
              </div>

              <div>
                <Link to={`/items/${cand.id}`} className="btn btn-secondary">
                  Inspect &amp; Verify Ownership
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
