import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SEARCH_FILTERS,
  filterItems,
  parseBasicSearchIntent,
} from './searchFilter';
import type { Item } from '../types/models';

const sampleItems: Item[] = [
  {
    id: '1',
    ownerUid: 'u1',
    ownerName: 'Amine',
    type: 'found',
    title: 'Black Sony Earbuds',
    category: 'electronics',
    color: 'black',
    description: 'Found near Science Library entrance.',
    campusArea: 'Science Library',
    date: '2026-11-27',
    status: 'active',
    questions: ['What sticker?'],
    createdAt: 1000,
    updatedAt: 1000,
  },
  {
    id: '2',
    ownerUid: 'u2',
    ownerName: 'Mouad',
    type: 'lost',
    title: 'Blue Hydro Water Bottle',
    category: 'other',
    color: 'blue',
    description: 'Left in Cafeteria Hall B.',
    campusArea: 'Cafeteria',
    date: '2026-11-28',
    status: 'returned',
    questions: [],
    createdAt: 2000,
    updatedAt: 2000,
  },
];

describe('filterItems', () => {
  it('filters active items by default and matches type/category/color/area', () => {
    const activeOnly = filterItems(sampleItems, DEFAULT_SEARCH_FILTERS);
    expect(activeOnly.map((i) => i.id)).toEqual(['1']);

    const byColor = filterItems(sampleItems, {
      ...DEFAULT_SEARCH_FILTERS,
      status: 'all',
      color: 'blue',
      campusArea: 'cafeteria',
    });
    expect(byColor.map((i) => i.id)).toEqual(['2']);
  });

  it('filters by extracted keywords and date range', () => {
    const byKeywords = filterItems(sampleItems, {
      ...DEFAULT_SEARCH_FILTERS,
      keywords: ['earbuds'],
      dateFrom: '2026-11-26',
      dateTo: '2026-11-28',
    });
    expect(byKeywords.map((i) => i.id)).toEqual(['1']);
  });

  it('extracts color, category, and keywords in parseBasicSearchIntent fallback', () => {
    const intent = parseBasicSearchIntent('I lost black accessory bracelet');
    expect(intent.color).toBe('black');
    expect(intent.category).toBe('accessories');
    expect(intent.keywords).toContain('bracelet');
    expect(intent.keywords).not.toContain('lost');
  });
});
