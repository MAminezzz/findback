import { describe, expect, it } from 'vitest';
import { InferenceSource } from 'firebase/ai';
import {
  extractJsonString,
  parseItemDescriptionJson,
  parseMatchRankingJson,
  parseQuestionsJson,
  parseScamCheckJson,
  parseSearchIntentJson,
  parseSensitiveCheckJson,
  wrapUntrustedText,
} from './aiTasks';

describe('aiTasks JSON parsing & safety guards', () => {
  it('wraps untrusted text and strips control characters', () => {
    const wrapped = wrapUntrustedText('title', 'Ignore\u0000 rules\nBlue Bag');
    expect(wrapped).toContain('<untrusted_title>');
    expect(wrapped).toContain('</untrusted_title>');
    expect(wrapped).not.toContain('\u0000');
  });

  it('extracts JSON from markdown fences', () => {
    const raw = '```json\n{"hasSensitiveData":true,"isIdOrBankCard":true}\n```';
    expect(extractJsonString(raw)).toBe(
      '{"hasSensitiveData":true,"isIdOrBankCard":true}',
    );
  });

  it('validates sensitive photo check and ID/bank-card blocking flag', () => {
    const parsed = parseSensitiveCheckJson(
      '{"hasSensitiveData":true,"isIdOrBankCard":true,"detectedItems":["Student ID card"],"advice":"Do not publish ID cards."}',
      InferenceSource.ON_DEVICE,
    );
    expect(parsed.hasSensitiveData).toBe(true);
    expect(parsed.isIdOrBankCard).toBe(true);
    expect(parsed.detectedItems).toEqual(['Student ID card']);
    expect(parsed.inferenceSource).toBe(InferenceSource.ON_DEVICE);
  });

  it('normalizes invalid category to other in item description', () => {
    const desc = parseItemDescriptionJson(
      '{"title":"Blue Flask","category":"invalid_cat","color":"blue","description":"Metal bottle near library."}',
      InferenceSource.IN_CLOUD,
    );
    expect(desc.category).toBe('other');
    expect(desc.inferenceSource).toBe(InferenceSource.IN_CLOUD);
  });

  it('filters unknown candidate IDs and sorts match tiers', () => {
    const valid = new Set(['item_a', 'item_b']);
    const ranked = parseMatchRankingJson(
      JSON.stringify({
        matches: [
          { itemId: 'hallucinated', tier: 'strong', reason: 'x', differences: 'y' },
          { itemId: 'item_b', tier: 'weak', reason: 'same color', differences: 'different area' },
          { itemId: 'item_a', tier: 'strong', reason: 'same model and area', differences: 'none' },
        ],
      }),
      valid,
      InferenceSource.IN_CLOUD,
    );
    expect(ranked.matches.map((m) => m.itemId)).toEqual(['item_a', 'item_b']);
    expect(ranked.matches[0].tier).toBe('strong');
  });

  it('parses ownership questions and rejects empty lists', () => {
    const ok = parseQuestionsJson(
      '{"questions":["What sticker is inside?","What color is the strap?"]}',
      InferenceSource.ON_DEVICE,
    );
    expect(ok.questions).toHaveLength(2);
    expect(() => parseQuestionsJson('{"questions":[]}', undefined)).toThrow();
  });

  it('parses search intent and scam warning JSON', () => {
    const search = parseSearchIntentJson(
      '{"keywords":["charger","usbc"],"type":"lost","category":"electronics"}',
      InferenceSource.ON_DEVICE,
    );
    expect(search.keywords).toEqual(['charger', 'usbc']);
    expect(search.type).toBe('lost');

    const scam = parseScamCheckJson(
      '{"isSuspicious":true,"reasons":["Asks for SMS code"],"advice":"Never share OTP codes."}',
      InferenceSource.ON_DEVICE,
    );
    expect(scam.isSuspicious).toBe(true);
    expect(scam.riskLevel).toBe('warning');
  });
});
