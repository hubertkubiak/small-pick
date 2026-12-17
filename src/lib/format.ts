/** 1 MB = 1 000 000 bytes (decimal), so the file also fits where MB = 1 048 576. */
export const BYTES_PER_MB = 1_000_000;

export const DEFAULT_LIMIT_MB = 10;

const oneDecimal = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const noDecimals = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
const upToTwoDecimals = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 });

/** 15 000 000 → "15,0 MB", 820 400 → "820 kB", 512 → "512 B". */
export function formatBytes(bytes: number): string {
  if (bytes >= BYTES_PER_MB) return `${oneDecimal.format(bytes / BYTES_PER_MB)} MB`;
  if (bytes >= 1000) return `${noDecimals.format(bytes / 1000)} kB`;
  return `${noDecimals.format(bytes)} B`;
}

/** 2.5 → "2,5". */
export function formatNumber(value: number): string {
  return upToTwoDecimals.format(value);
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

/** Message shown next to the limit field, or null when the value is valid. */
export function limitError(input: string): string | null {
  if (input.trim() === '') return 'Wpisz limit rozmiaru w MB.';
  return parseLimit(input) === null ? 'Limit musi być liczbą większą od zera, np. 10 albo 2,5.' : null;
}

/** MB → bytes, rounded down so the result never exceeds the limit. */
export function limitToBytes(mb: number): number {
  return Math.floor(mb * BYTES_PER_MB);
}

/** "wakacje.png" → "wakacje-zmniejszone.jpg". */
export function outputFileName(originalName: string): string {
  const dot = originalName.lastIndexOf('.');
  const base = dot > 0 ? originalName.slice(0, dot) : originalName;
  return `${base}-zmniejszone.jpg`;
}

const SUPPORTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SUPPORTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

/** JPEG, PNG and WebP. Falls back to the extension when the browser gives no type. */
export function isSupportedImage(file: Pick<File, 'type' | 'name'>): boolean {
  if (file.type) return SUPPORTED_TYPES.has(file.type);
  return SUPPORTED_EXTENSIONS.test(file.name);
}

export const ACCEPT_ATTRIBUTE = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

/** Polish plural: pluralize(1, 'zdjęcie', 'zdjęcia', 'zdjęć') → "zdjęcie", 5 → "zdjęć". */
export function pluralize(count: number, one: string, few: string, many: string): string {
  if (count === 1) return one;
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  return lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
}
