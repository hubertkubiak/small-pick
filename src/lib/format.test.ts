import { describe, expect, it } from 'vitest';
import {
  formatBytes,
  isSupportedImage,
  limitError,
  limitToBytes,
  outputFileName,
  formatCount,
  parseLimit,
} from './format';

/** Intl uses non-breaking spaces; compare with regular ones. */
const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('formatBytes', () => {
  it('formats megabytes with a decimal point in English (default)', () => {
    expect(formatBytes(15_000_000)).toBe('15.0 MB');
    expect(formatBytes(9_730_000, 'en-US')).toBe('9.7 MB');
  });

  it('formats megabytes with a decimal comma in Polish', () => {
    expect(plain(formatBytes(15_000_000, 'pl-PL'))).toBe('15,0 MB');
    expect(plain(formatBytes(9_730_000, 'pl-PL'))).toBe('9,7 MB');
  });

  it('uses decimal megabytes (1 MB = 1 000 000 B)', () => {
    expect(formatBytes(1_000_000)).toBe('1.0 MB');
    expect(plain(formatBytes(999_999, 'pl-PL'))).toBe('1000 kB');
  });

  it('formats kilobytes and bytes', () => {
    expect(formatBytes(820_400)).toBe('820 kB');
    expect(formatBytes(512, 'pl-PL')).toBe('512 B');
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

  it('tells why the input is invalid', () => {
    expect(limitError('')).toBe('empty');
    expect(limitError('  ')).toBe('empty');
    expect(limitError('-3')).toBe('invalid');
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
  it('replaces the extension with -compressed.jpg by default', () => {
    expect(outputFileName('holiday.png')).toBe('holiday-compressed.jpg');
    expect(outputFileName('IMG_0001.JPG')).toBe('IMG_0001-compressed.jpg');
  });

  it('uses the given suffix', () => {
    expect(outputFileName('wakacje.png', '-zmniejszone')).toBe('wakacje-zmniejszone.jpg');
  });

  it('keeps dots inside the name', () => {
    expect(outputFileName('2024.07.01 plaża.webp', '-zmniejszone')).toBe('2024.07.01 plaża-zmniejszone.jpg');
  });

  it('handles names without an extension', () => {
    expect(outputFileName('photo')).toBe('photo-compressed.jpg');
    expect(outputFileName('.jpg')).toBe('.jpg-compressed.jpg');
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

describe('formatCount', () => {
  const pl = { one: 'zdjęcie', few: 'zdjęcia', many: 'zdjęć', other: 'zdjęcia' };
  const en = { one: 'photo', other: 'photos' };

  it('uses English plural forms', () => {
    expect(formatCount(1, en)).toBe('1 photo');
    expect(formatCount(2, en)).toBe('2 photos');
    expect(formatCount(0, en)).toBe('0 photos');
  });

  it('uses Polish plural forms', () => {
    const photos = (n: number) => formatCount(n, pl, 'pl-PL');
    expect(photos(1)).toBe('1 zdjęcie');
    expect(photos(2)).toBe('2 zdjęcia');
    expect(photos(4)).toBe('4 zdjęcia');
    expect(photos(5)).toBe('5 zdjęć');
    expect(photos(12)).toBe('12 zdjęć');
    expect(photos(22)).toBe('22 zdjęcia');
    expect(photos(0)).toBe('0 zdjęć');
  });
});
