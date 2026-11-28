import { describe, expect, it } from 'vitest';
import { InferenceSource } from 'firebase/ai';
import { formatInferenceSourceLabel } from './ai';

describe('formatInferenceSourceLabel', () => {
  it('formats ON_DEVICE accurately', () => {
    expect(formatInferenceSourceLabel(InferenceSource.ON_DEVICE)).toBe(
      'Processed on your device',
    );
  });

  it('formats IN_CLOUD accurately', () => {
    expect(formatInferenceSourceLabel(InferenceSource.IN_CLOUD)).toBe(
      'Processed in the cloud',
    );
  });

  it('handles undefined safely', () => {
    expect(formatInferenceSourceLabel(undefined)).toBe(
      'Inference source unavailable',
    );
  });
});
