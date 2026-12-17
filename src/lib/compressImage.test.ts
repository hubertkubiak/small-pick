import { describe, expect, it } from 'vitest';
import { nextScale, scaledSize } from './compressImage';

describe('nextScale', () => {
  it('scales by the square root of the size ratio with a 5% margin', () => {
    // 4× too big → half the side length, times 0.95.
    expect(nextScale(1, 1_000_000, 4_000_000)).toBeCloseTo(0.475);
  });

  it('compounds with the current scale', () => {
    expect(nextScale(0.5, 1_000_000, 4_000_000)).toBeCloseTo(0.2375);
  });

  it('always shrinks when the file is too big', () => {
    expect(nextScale(1, 999_999, 1_000_000)).toBeLessThan(1);
  });
});

describe('scaledSize', () => {
  it('keeps the aspect ratio and rounds to whole pixels', () => {
    expect(scaledSize(4000, 3000, 0.475)).toEqual({ width: 1900, height: 1425 });
    expect(scaledSize(3024, 4032, 0.333)).toEqual({ width: 1007, height: 1343 });
  });

  it('never goes below 1 px', () => {
    expect(scaledSize(4000, 10, 0.001)).toEqual({ width: 4, height: 1 });
    expect(scaledSize(10, 10, 0)).toEqual({ width: 1, height: 1 });
  });
});
