import { describe, expect, it } from 'vitest';
import {
  formatBytes,
  isSupportedImage,
  limitError,
  limitToBytes,
  outputFileName,
  parseLimit,
  pluralize,
} from './format';

/** Intl uses non-breaking spaces; compare with regular ones. */
const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('formatBytes', () => {
  it('formats megabytes with a decimal comma', () => {
    expect(plain(formatBytes(15_000_000))).toBe('15,0 MB');
    expect(plain(formatBytes(9_730_000))).toBe('9,7 MB');
  });

  it('uses decimal megabytes (1 MB = 1 000 000 B)', () => {
    expect(plain(formatBytes(1_000_000))).toBe('1,0 MB');
    expect(plain(formatBytes(999_999))).toBe('1000 kB');
  });

  it('formats kilobytes and bytes', () => {
    expect(plain(formatBytes(820_400))).toBe('820 kB');
    expect(plain(formatBytes(512))).toBe('512 B');
  });
});

describe('parseLimit', () => {
  it('parses integers and decimals with a dot', () => {
    expect(parseLimit('10')).toBe(10);
    expect(parseLimit('2.5')).toBe(2.5);
  });

  it('treats a comma like a dot', () => {
    expect(parseLimit('2,5')).toBe(2.5);
    expect(parseLimit(' 0,75 ')).toBe(0.75);
  });

  it.each(['', '   ', '0', '0,0', '-1', 'abc', '1,2,3', '2..5', 'NaN', 'Infinity', '1e3'])(
    'rejects %j',
    (input) => {
      expect(parseLimit(input)).toBeNull();
    },
  );

  it('explains invalid input', () => {
    expect(limitError('')).toMatch(/Wpisz/);
    expect(limitError('-3')).toMatch(/większą od zera/);
    expect(limitError('2,5')).toBeNull();
  });
});

describe('limitToBytes', () => {
  it('converts decimal megabytes and never rounds up', () => {
    expect(limitToBytes(10)).toBe(10_000_000);
    expect(limitToBytes(2.5)).toBe(2_500_000);
    expect(limitToBytes(0.0000015)).toBe(1);
  });
});

describe('outputFileName', () => {
  it('replaces the extension with -zmniejszone.jpg', () => {
    expect(outputFileName('wakacje.png')).toBe('wakacje-zmniejszone.jpg');
    expect(outputFileName('IMG_0001.JPG')).toBe('IMG_0001-zmniejszone.jpg');
  });

  it('keeps dots inside the name', () => {
    expect(outputFileName('2024.07.01 plaża.webp')).toBe('2024.07.01 plaża-zmniejszone.jpg');
  });

  it('handles names without an extension', () => {
    expect(outputFileName('zdjecie')).toBe('zdjecie-zmniejszone.jpg');
    expect(outputFileName('.jpg')).toBe('.jpg-zmniejszone.jpg');
  });
});

describe('isSupportedImage', () => {
  it('accepts JPEG, PNG and WebP', () => {
    expect(isSupportedImage({ type: 'image/jpeg', name: 'a.jpg' })).toBe(true);
    expect(isSupportedImage({ type: 'image/png', name: 'a.png' })).toBe(true);
    expect(isSupportedImage({ type: 'image/webp', name: 'a.webp' })).toBe(true);
  });

  it('rejects HEIC and other files', () => {
    expect(isSupportedImage({ type: 'image/heic', name: 'a.heic' })).toBe(false);
    expect(isSupportedImage({ type: 'application/pdf', name: 'a.pdf' })).toBe(false);
    expect(isSupportedImage({ type: '', name: 'a.heic' })).toBe(false);
  });

  it('falls back to the extension when the type is empty', () => {
    expect(isSupportedImage({ type: '', name: 'a.JPEG' })).toBe(true);
  });
});

describe('pluralize', () => {
  const photos = (n: number) => `${n} ${pluralize(n, 'zdjęcie', 'zdjęcia', 'zdjęć')}`;

  it('uses Polish plural forms', () => {
    expect(photos(1)).toBe('1 zdjęcie');
    expect(photos(2)).toBe('2 zdjęcia');
    expect(photos(4)).toBe('4 zdjęcia');
    expect(photos(5)).toBe('5 zdjęć');
    expect(photos(12)).toBe('12 zdjęć');
    expect(photos(22)).toBe('22 zdjęcia');
    expect(photos(0)).toBe('0 zdjęć');
  });
});
