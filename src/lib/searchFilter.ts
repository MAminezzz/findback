import type { Item, ItemCategory, ItemStatus, ItemType } from '../types/models';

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
