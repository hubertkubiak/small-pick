import { describe, expect, it } from 'vitest';
import { formatBytes, formatCount, formatNumber } from '../lib/format';
import { DEFAULT_LANG, detectLang, isLang, LANGS, MESSAGES, type Fmt } from './messages';
import type { Issue } from '../types';

describe('messages', () => {
  it('defaults to English', () => {
    expect(DEFAULT_LANG).toBe('en');
  });

  it('recognises supported languages only', () => {
    expect(isLang('en')).toBe(true);
    expect(isLang('pl')).toBe(true);
    expect(isLang('de')).toBe(false);
    expect(isLang(null)).toBe(false);
  });

  it('uses Polish on a Polish device and English otherwise', () => {
    expect(detectLang('pl')).toBe('pl');
    expect(detectLang('pl-PL')).toBe('pl');
    expect(detectLang('PL-pl')).toBe('pl');
    expect(detectLang('en-US')).toBe('en');
    expect(detectLang('de-DE')).toBe('en');
    expect(detectLang('plt')).toBe('en');
    expect(detectLang('')).toBe('en');
    expect(detectLang(undefined)).toBe('en');
  });

  const issues: Issue[] = [
    { kind: 'decode' },
    { kind: 'dimensions' },
    { kind: 'unknown' },
    { kind: 'too-large', sizeAtMinQuality: 3_300_000, resized: false },
    { kind: 'too-large', sizeAtMinQuality: 3_300_000, resized: true },
  ];

  it.each(LANGS)('describes every issue in %s, with sizes in the local format', (lang) => {
    const t = MESSAGES[lang];
    const fmt: Fmt = {
      bytes: (b) => formatBytes(b, t.locale),
      number: (n) => formatNumber(n, t.locale),
      count: (n, forms) => formatCount(n, forms, t.locale),
    };
    for (const issue of issues) expect(t.issue(issue, fmt).length).toBeGreaterThan(10);
    expect(t.issue(issues[3]!, fmt)).toContain(lang === 'pl' ? '3,3 MB' : '3.3 MB');
  });

  it('names downloads in the chosen language', () => {
    expect(MESSAGES.en.fileSuffix).toBe('-compressed');
    expect(MESSAGES.pl.fileSuffix).toBe('-zmniejszone');
  });
});
