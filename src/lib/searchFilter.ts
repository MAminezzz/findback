import type { Item, ItemCategory, ItemStatus, ItemType } from '../types/models';

const STOP_WORDS = new Set([
  'i', 'my', 'me', 'we', 'the', 'a', 'an', 'in', 'on', 'at', 'near', 'around',
  'with', 'and', 'or', 'for', 'to', 'of', 'it', 'is', 'was', 'yesterday', 'today',
  'lost', 'found', 'item', 'thing', 'something',
]);

const KNOWN_COLORS = [
  'black', 'white', 'blue', 'navy', 'red', 'green', 'yellow', 'gray', 'grey',
  'brown', 'silver', 'gold', 'pink', 'purple', 'orange', 'beige',
];

const CATEGORY_HINTS: Array<{ match: RegExp; category: ItemCategory }> = [
  { match: /\b(phone|iphone|samsung|earbud|airpod|headphone|laptop|charger|cable|usb|tablet|watch|smartwatch|mouse|keyboard|electronic)/i, category: 'electronics' },
  { match: /\b(key|keys|keychain|fob|lanyard)/i, category: 'keys' },
  { match: /\b(bag|backpack|satchel|purse|tote|wallet|pouch)/i, category: 'bags' },
  { match: /\b(jacket|coat|hoodie|sweater|shirt|scarf|hat|cap|shoe|glove|cloth)/i, category: 'clothing' },
  { match: /\b(book|notebook|textbook|binder|folder|diary|journal)/i, category: 'books' },
  { match: /\b(bracelet|ring|necklace|earring|glasses|sunglasses|accessor)/i, category: 'accessories' },
  { match: /\b(ball|racket|bottle|gym|sport|helmet)/i, category: 'sports' },
];

export interface BasicSearchIntent {
  keywords: string[];
  type?: ItemType;
  category?: ItemCategory;
  color?: string;
}

/** Extracts basic local keywords, color, and category without calling AI. */
export function parseBasicSearchIntent(queryText: string): BasicSearchIntent {
  const lower = queryText.toLowerCase();
  const tokens = lower
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));

  const color = KNOWN_COLORS.find((c) => tokens.includes(c));
  const categoryHit = CATEGORY_HINTS.find((h) => h.match.test(lower));

  // Notice: when a user searches "I lost X", they usually want matching "found" posts,
  // unless we match across keywords cleanly; leave type undefined so both show up safely.
  const uniqueKeywords = Array.from(new Set(tokens)).slice(0, 8);
  return {
    keywords: uniqueKeywords,
    category: categoryHit?.category,
    color: color === 'grey' ? 'gray' : color,
  };
}

export interface ItemSearchFilters {
  queryText: string;
  keywords: string[];
  type: ItemType | 'all';
  category: ItemCategory | 'all';
  color: string;
  campusArea: string;
  dateFrom: string;
  dateTo: string;
  status: ItemStatus | 'all';
}

export const DEFAULT_SEARCH_FILTERS: ItemSearchFilters = {
  queryText: '',
  keywords: [],
  type: 'all',
  category: 'all',
  color: '',
  campusArea: '',
  dateFrom: '',
  dateTo: '',
  status: 'active',
};

export function filterItems(
  items: Item[],
  filters: ItemSearchFilters,
): Item[] {
  const colorFilter = filters.color.trim().toLowerCase();
  const areaFilter = filters.campusArea.trim().toLowerCase();
  const textTokens = filters.queryText
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 1);
  const searchTokens =
    filters.keywords.length > 0 ? filters.keywords : textTokens;

  return items.filter((item) => {
    if (filters.type !== 'all' && item.type !== filters.type) return false;
    if (filters.category !== 'all' && item.category !== filters.category)
      return false;
    if (filters.status !== 'all' && item.status !== filters.status)
      return false;
    if (colorFilter && !item.color.toLowerCase().includes(colorFilter))
      return false;
    if (areaFilter && !item.campusArea.toLowerCase().includes(areaFilter))
      return false;
    if (filters.dateFrom && item.date < filters.dateFrom) return false;
    if (filters.dateTo && item.date > filters.dateTo) return false;

    if (searchTokens.length > 0) {
      const haystack = [
        item.title,
        item.description,
        item.color,
        item.campusArea,
        item.category,
      ]
        .join(' ')
        .toLowerCase();
      const anyMatch = searchTokens.some((tok) =>
        haystack.includes(tok.toLowerCase()),
      );
      if (!anyMatch) return false;
    }

    return true;
  });
}
