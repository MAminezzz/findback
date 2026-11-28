import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { InferenceSource } from 'firebase/ai';
import { RotateCcw, Search, Sparkles } from 'lucide-react';
import { listRecentItems } from '../lib/firestore';
import { formatAIError, parseNaturalLanguageSearch } from '../lib/aiTasks';
import {
  DEFAULT_SEARCH_FILTERS,
  filterItems,
  type ItemSearchFilters,
} from '../lib/searchFilter';
import { ItemCard } from '../components/ItemCard';
import { InferenceBadge } from '../components/InferenceBadge';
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

export function BrowsePage() {
  const [items, setItems] = useState<Item[]>([]);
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

  const filteredItems = useMemo(
    () => filterItems(items, filters),
    [items, filters],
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
        <h1 style={{ margin: 0 }}>Browse &amp; Search Campus Items</h1>
        <Link to="/post" className="btn">
          Post Lost / Found Item
        </Link>
      </div>

      <form className="card stack" onSubmit={(e) => void handleAiSearch(e)}>
        <div className="field">
          <label htmlFor="browse-nl-query">
            Natural-Language or Keyword Search
          </label>
          <div className="row">
            <input
              id="browse-nl-query"
              className="input"
              style={{ flex: 1, minWidth: '220px' }}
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

        <div className="grid-2">
          <div className="row">
            <div className="field" style={{ flex: 1, minWidth: '120px' }}>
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

            <div className="field" style={{ flex: 1, minWidth: '140px' }}>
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

            <div className="field" style={{ flex: 1, minWidth: '120px' }}>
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

          <div className="row">
            <div className="field" style={{ flex: 1, minWidth: '110px' }}>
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
            <div className="field" style={{ flex: 1, minWidth: '130px' }}>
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
            <div className="field" style={{ flex: 1, minWidth: '130px' }}>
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
        </div>
      </form>

      {loadError && (
        <div className="alert alert-danger row" style={{ justifyContent: 'space-between' }}>
          <span>{loadError}</span>
          <button type="button" className="btn btn-secondary" onClick={loadItems}>
            Retry
          </button>
        </div>
      )}

      {loading && <div className="card muted">Loading campus items...</div>}

      {!loading && !loadError && filteredItems.length === 0 && (
        <div className="card stack">
          <div className="row">
            <Search size={18} aria-hidden="true" />
            <strong>No matching items found</strong>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Try widening your filters or post a lost/found report so others can
            match with you.
          </p>
        </div>
      )}

      <div className="grid-2">
        {filteredItems.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
