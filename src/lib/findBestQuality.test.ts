import { describe, expect, it, vi } from 'vitest';
import { findBestQuality, type Encode } from './findBestQuality';

/** Fake encoder: size grows linearly with quality, like a (very) tidy JPEG. */
function linearEncoder(bytesPerQualityStep: number, base = 0) {
  return vi.fn<Encode>(async (quality) => new Blob([new Uint8Array(base + quality * bytesPerQualityStep)]));
}

describe('findBestQuality', () => {
  it('returns the highest quality that fits the limit', async () => {
    const encode = linearEncoder(1000); // quality q -> q * 1000 bytes
    const { best } = await findBestQuality(encode, 83_500);
    expect(best?.quality).toBe(83);
    expect(best?.blob.size).toBe(83_000);
  });

  it('returns quality 100 when everything fits', async () => {
    const encode = linearEncoder(10);
    const result = await findBestQuality(encode, 1_000_000);
    expect(result.best?.quality).toBe(100);
    expect(result.sizeAtMinQuality).toBeNull();
  });

  it('returns best: null and sizeAtMinQuality when nothing fits', async () => {
    const encode = linearEncoder(1000);
    const result = await findBestQuality(encode, 10_000);
    expect(result.best).toBeNull();
    expect(result.sizeAtMinQuality).toBe(50_000);
  });

  it('accepts a file exactly equal to the limit', async () => {
    const encode = linearEncoder(1000);
    const { best } = await findBestQuality(encode, 70_000);
    expect(best?.quality).toBe(70);
    expect(best?.blob.size).toBe(70_000);
  });

  it.each([1, 49_999, 50_000, 63_000, 77_777, 99_999, 100_000, 10_000_000])(
    'calls encode at most 7 times (limit %i)',
    async (limit) => {
      const encode = linearEncoder(1000);
      await findBestQuality(encode, limit);
      expect(encode.mock.calls.length).toBeLessThanOrEqual(7);
    },
  );

  it('returns the kept blob without encoding the winner again', async () => {
    const encode = linearEncoder(1000);
    const { best } = await findBestQuality(encode, 83_500);
    const winnerCalls = encode.mock.calls.filter(([q]) => q === 83);
    expect(winnerCalls).toHaveLength(1);
    expect(best?.blob).toBe(await encode.mock.results[encode.mock.calls.findIndex(([q]) => q === 83)]!.value);
  });

  it('only passes integer qualities within the range', async () => {
    const encode = linearEncoder(1000);
    await findBestQuality(encode, 61_234);
    for (const [q] of encode.mock.calls) {
      expect(Number.isInteger(q)).toBe(true);
      expect(q).toBeGreaterThanOrEqual(50);
      expect(q).toBeLessThanOrEqual(100);
    }
  });

  it('respects custom bounds', async () => {
    const encode = linearEncoder(1000);
    const { best } = await findBestQuality(encode, 1_000_000, 60, 90);
    expect(best?.quality).toBe(90);
  });
});
