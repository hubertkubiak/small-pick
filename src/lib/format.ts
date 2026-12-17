/** 1 MB = 1 000 000 bytes (decimal), so the file also fits where MB = 1 048 576. */
export const BYTES_PER_MB = 1_000_000;

export const DEFAULT_LIMIT_MB = 10;

export const DEFAULT_LOCALE = 'en-US';

const formatters = new Map<string, Intl.NumberFormat>();

function numberFormat(locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

/** 15 000 000 → "15.0 MB" (en) / "15,0 MB" (pl); 820 400 → "820 kB"; 512 → "512 B". */
export function formatBytes(bytes: number, locale: string = DEFAULT_LOCALE): string {
  if (bytes >= BYTES_PER_MB) {
    const oneDecimal = numberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return `${oneDecimal.format(bytes / BYTES_PER_MB)} MB`;
  }
  const noDecimals = numberFormat(locale, { maximumFractionDigits: 0 });
  if (bytes >= 1000) return `${noDecimals.format(bytes / 1000)} kB`;
  return `${noDecimals.format(bytes)} B`;
}

/** 2.5 → "2.5" (en) / "2,5" (pl). */
export function formatNumber(value: number, locale: string = DEFAULT_LOCALE): string {
  return numberFormat(locale, { maximumFractionDigits: 2 }).format(value);
}

/**
 * Count with the right plural form for the locale:
 * formatCount(5, { one: 'zdjęcie', few: 'zdjęcia', many: 'zdjęć', other: 'zdjęcia' }, 'pl-PL') → "5 zdjęć".
 */
export function formatCount(
  count: number,
  forms: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string },
  locale: string = DEFAULT_LOCALE,
): string {
  const category = new Intl.PluralRules(locale).select(count);
  return `${formatNumber(count, locale)} ${forms[category] ?? forms.other}`;
}

/** 4000, 3000 → "4000 × 3000 px". */
export function formatDimensions(width: number, height: number): string {
  return `${width} × ${height} px`;
}

/**
 * Parses the limit field. Accepts a comma or a dot as the decimal separator.
 * Returns the limit in MB, or null when the input is empty, not a number,
 * zero or negative.
 */
export function parseLimit(input: string): number | null {
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export type LimitError = 'empty' | 'invalid';

/** Why the limit field is invalid, or null when the value is fine. */
export function limitError(input: string): LimitError | null {
  if (input.trim() === '') return 'empty';
  return parseLimit(input) === null ? 'invalid' : null;
}

/** MB → bytes, rounded down so the result never exceeds the limit. */
export function limitToBytes(mb: number): number {
  return Math.floor(mb * BYTES_PER_MB);
}

/** "holiday.png" → "holiday-compressed.jpg"; the suffix depends on the language. */
export function outputFileName(originalName: string, suffix = '-compressed'): string {
  const dot = originalName.lastIndexOf('.');
  const base = dot > 0 ? originalName.slice(0, dot) : originalName;
  return `${base}${suffix}.jpg`;
}

const SUPPORTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SUPPORTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

/** JPEG, PNG and WebP. Falls back to the extension when the browser gives no type. */
export function isSupportedImage(file: Pick<File, 'type' | 'name'>): boolean {
  if (file.type) return SUPPORTED_TYPES.has(file.type);
  return SUPPORTED_EXTENSIONS.test(file.name);
}

export const ACCEPT_ATTRIBUTE = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
