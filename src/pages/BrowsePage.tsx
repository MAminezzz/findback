import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { InferenceSource } from 'firebase/ai';
import { Eye, RotateCcw, Search, Sparkles } from 'lucide-react';
import { listRecentItems } from '../lib/firestore';
import { FICTIONAL_DEMO_ITEMS } from '../data/demoItems';
import { formatAIError, parseNaturalLanguageSearch } from '../lib/aiTasks';
import {
  DEFAULT_SEARCH_FILTERS,
  filterItems,
  type ItemSearchFilters,
} from '../lib/searchFilter';
import { ItemCard } from '../components/ItemCard';
import { InferenceBadge } from '../components/InferenceBadge';
import { EmptyState, SkeletonCard } from '../components/ui';
import type { Item, ItemCategory, ItemStatus, ItemType } from '../types/models';

const CATEGORIES: Array<ItemCategory | 'all'> = [
  'all',
  'electronics',
  'keys',
  'bags',
  'clothing',
  'books',
  'accessories',
  'sports',
  'other',
];

const QUICK_AREAS = [
  '',
  'Science Library',
  'Engineering Building',
  'Cafeteria',
  'Student Center',
];

export function BrowsePage() {
  const [items, setItems] = useState<Item[]>([]);
  const [demoMode, setDemoMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filters, setFilters] = useState<ItemSearchFilters>(
    DEFAULT_SEARCH_FILTERS,
  );
  const [arabicConsent, setArabicConsent] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRan, setAiRan] = useState(false);
  const [aiSource, setAiSource] = useState<InferenceSource | undefined>(
    undefined,
  );
  const [aiError, setAiError] = useState<string | null>(null);

  const loadItems = () => {
    setDemoMode(false);
    setLoading(true);
    setLoadError(null);
    void listRecentItems(100)
      .then((data) => {
        setItems(data);
        setLoading(false);
      })
      .catch((err) => {
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Could not load items from Firestore.',
        );
        setLoading(false);
      });
  };

  useEffect(() => {
    let active = true;
    void listRecentItems(100)
      .then((data) => {
        if (active) {
          setItems(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Could not load items from Firestore.',
          );
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const displayedSource = demoMode ? FICTIONAL_DEMO_ITEMS : items;
  const filteredItems = useMemo(
    () => filterItems(displayedSource, filters),
    [displayedSource, filters],
  );

  const handleAiSearch = async (e: FormEvent) => {
    e.preventDefault();
    setAiError(null);
    const queryText = filters.queryText.trim();
    if (!queryText) return;

    setAiLoading(true);
    try {
      const intent = await parseNaturalLanguageSearch(queryText, {
        arabicOrDarijaConsent: arabicConsent,
      });
      setFilters((prev) => ({
        ...prev,
        keywords: intent.keywords,
        type: intent.type ?? prev.type,
        category: intent.category ?? prev.category,
        color: intent.color ?? prev.color,
        campusArea: intent.campusArea ?? prev.campusArea,
      }));
      setAiSource(intent.inferenceSource);
      setAiRan(true);
    } catch (err) {
      setAiError(formatAIError(err));
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ margin: 0 }}>Browse &amp; Search Campus Items</h1>
          <p className="muted" style={{ margin: 0 }}>
            Filter by type, campus area, color, or describe what you lost in natural language.
          </p>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              if (demoMode) {
                loadItems();
              } else {
                setDemoMode(true);
                setLoadError(null);
                setLoading(false);
              }
            }}
          >
            <Eye size={16} aria-hidden="true" />
            {demoMode ? 'Show Live Firestore Items' : 'Preview Fictional Demo'}
          </button>
          <Link to="/post" className="btn">
            Post Lost / Found Item
          </Link>
        </div>
      </div>

      {demoMode && (
        <div className="alert alert-warn row" style={{ justifyContent: 'space-between' }}>
          <span>
            Showing <strong>fictional local demo items</strong> for UI preview.
            These are not stored in Firestore.
          </span>
          <button type="button" className="btn btn-secondary" onClick={loadItems}>
            Switch to Live Data
          </button>
        </div>
      )}

      <form className="card stack" onSubmit={(e) => void handleAiSearch(e)}>
        <div className="field">
          <label htmlFor="browse-nl-query">
            Natural-Language or Keyword Search
          </label>
          <div className="row">
            <input
              id="browse-nl-query"
              className="input"
              style={{ flex: '1 1 240px', minWidth: 0 }}
              placeholder="e.g., I lost a black backpack near the library yesterday"
              value={filters.queryText}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  queryText: e.target.value,
                  keywords: [],
                }))
              }
            />
            <button
              type="submit"
              className="btn"
              disabled={aiLoading || !filters.queryText.trim()}
            >
              <Sparkles size={16} aria-hidden="true" />
              {aiLoading ? 'Parsing...' : 'AI Search'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setFilters(DEFAULT_SEARCH_FILTERS);
                setAiRan(false);
                setAiError(null);
              }}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        <div className="row" style={{ gap: '8px' }}>
          {(['all', 'lost', 'found'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={filters.type === t ? 'chip active' : 'chip'}
              onClick={() => setFilters((prev) => ({ ...prev, type: t }))}
            >
              {t === 'all' ? 'All Types' : t === 'lost' ? 'Lost Only' : 'Found Only'}
            </button>
          ))}
          {QUICK_AREAS.filter(Boolean).map((area) => (
            <button
              key={area}
              type="button"
              className={filters.campusArea === area ? 'chip active' : 'chip'}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  campusArea: prev.campusArea === area ? '' : area,
                }))
              }
            >
              {area}
            </button>
          ))}
        </div>

        <label className="row" style={{ cursor: 'pointer', fontSize: '0.9rem' }}>
          <input
            type="checkbox"
            checked={arabicConsent}
            onChange={(e) => setArabicConsent(e.target.checked)}
          />
          <span>
            Allow cloud AI (<code className="mono">ONLY_IN_CLOUD</code>) for
            Arabic or Darija search queries
          </span>
        </label>

        {aiRan && (
          <div className="row">
            <InferenceBadge source={aiSource} />
            {filters.keywords.length > 0 && (
              <span className="muted">
                Extracted keywords: {filters.keywords.join(', ')}
              </span>
            )}
          </div>
        )}
        {aiError && <div className="alert alert-warn">{aiError}</div>}

        <div className="grid-3">
          <div className="field">
            <label htmlFor="filter-type">Type</label>
            <select
              id="filter-type"
              className="select"
              value={filters.type}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  type: e.target.value as ItemType | 'all',
                }))
              }
            >
              <option value="all">All</option>
              <option value="lost">Lost</option>
              <option value="found">Found</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="select"
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  category: e.target.value as ItemCategory | 'all',
                }))
              }
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              className="select"
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value as ItemStatus | 'all',
                }))
              }
            >
              <option value="active">Active only</option>
              <option value="returned">Returned</option>
              <option value="all">All</option>
            </select>
          </div>
        </div>

        <div className="grid-3">
          <div className="field">
            <label htmlFor="filter-color">Color</label>
            <input
              id="filter-color"
              className="input"
              placeholder="e.g. black"
              value={filters.color}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, color: e.target.value }))
              }
            />
          </div>
          <div className="field">
            <label htmlFor="filter-area">Campus Area</label>
            <input
              id="filter-area"
              className="input"
              placeholder="e.g. Library"
              value={filters.campusArea}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  campusArea: e.target.value,
                }))
              }
            />
          </div>
          <div className="field">
            <label htmlFor="filter-date-from">From Date</label>
            <input
              id="filter-date-from"
              type="date"
              className="input"
              value={filters.dateFrom}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
              }
            />
          </div>
        </div>
      </form>

      {loadError && !demoMode && (
        <div className="alert alert-warn row" style={{ justifyContent: 'space-between' }}>
          <span>
            Live Firestore database is not ready yet ({loadError}). You can
            preview the fictional campus feed right now or retry after enabling Firestore.
          </span>
          <div className="row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setDemoMode(true);
                setLoadError(null);
              }}
            >
              Preview Demo Data
            </button>
            <button type="button" className="btn btn-secondary" onClick={loadItems}>
              Retry
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="grid-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {!loading && !loadError && filteredItems.length === 0 && (
        <EmptyState
          icon={<Search size={22} aria-hidden="true" />}
          title="No matching items found"
          description="Try widening your filters, preview fictional demo items, or post a lost/found report."
          action={
            <div className="row">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setDemoMode(true);
                  setFilters(DEFAULT_SEARCH_FILTERS);
                }}
              >
                Preview Demo Items
              </button>
              <Link to="/post" className="btn">
                Post Lost / Found Item
              </Link>
            </div>
          }
        />
      )}

      <div className="grid-2">
        {filteredItems.map((item) => (
          <ItemCard key={item.id} item={item} isDemoPreview={demoMode} />
        ))}
      </div>
    </div>
  );
}
