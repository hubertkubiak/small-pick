import { findBestQuality, MIN_QUALITY } from './findBestQuality';

interface Dimensions {
  width: number;
  height: number;
  /** Dimensions of the decoded original (after EXIF orientation). */
  original: { width: number; height: number };
}

export type CompressOutcome =
  | ({ status: 'skipped'; blob: Blob; quality: null } & Dimensions)
  | ({ status: 'done'; blob: Blob; quality: number } & Dimensions)
  | ({ status: 'too-large'; sizeAtMinQuality: number; resized: boolean } & Dimensions);

export interface CompressOptions {
  targetBytes: number;
  allowResize: boolean;
}

/** How many times the image may be scaled down before giving up. */
export const MAX_RESIZE_ATTEMPTS = 5;

/**
 * Next scale factor: file size grows roughly with the pixel count, so scale
 * each side by the square root of the size ratio, with a 5% safety margin.
 */
export function nextScale(currentScale: number, targetBytes: number, sizeAtMinQuality: number): number {
  return currentScale * Math.sqrt(targetBytes / sizeAtMinQuality) * 0.95;
}

/** Keeps the aspect ratio, rounds to whole pixels, never below 1 px. */
export function scaledSize(width: number, height: number, scale: number): { width: number; height: number } {
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** An expected failure; the UI turns `code` into a message in the current language. */
export class CompressError extends Error {
  constructor(readonly code: 'decode' | 'dimensions') {
    super(code === 'decode' ? 'Could not decode the image' : 'Canvas could not encode the image');
    this.name = 'CompressError';
  }
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    // 'from-image' applies the EXIF orientation, so phone photos stay upright.
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new CompressError('decode');
  }
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new CompressError('dimensions'))),
      'image/jpeg',
      quality / 100,
    );
  });
}

function draw(canvas: HTMLCanvasElement, bitmap: ImageBitmap, width: number, height: number) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new CompressError('dimensions');
  // JPEG has no alpha: paint white first, or transparent areas turn black.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
}

/**
 * Compresses one photo to a JPEG of at most `targetBytes`, at the highest
 * quality that fits. Always works from the original file. When `allowResize`
 * is on and even quality 50 is too big, scales the image down and retries.
 */
export async function compressImage(
  file: File,
  { targetBytes, allowResize }: CompressOptions,
): Promise<CompressOutcome> {
  const bitmap = await decode(file);
  const canvas = document.createElement('canvas');
  try {
    const original = { width: bitmap.width, height: bitmap.height };

    if (file.size <= targetBytes) {
      return { status: 'skipped', blob: file, quality: null, ...original, original };
    }

    let size = original;
    let scale = 1;
    for (let attempt = 0; ; attempt++) {
      draw(canvas, bitmap, size.width, size.height);
      const search = await findBestQuality((q) => toJpeg(canvas, q), targetBytes, MIN_QUALITY);

      if (search.best) {
        return { status: 'done', blob: search.best.blob, quality: search.best.quality, ...size, original };
      }

      // Always set when nothing fits; the fallback only satisfies the type.
      const sizeAtMinQuality = search.sizeAtMinQuality ?? file.size;
      const tooLarge = { status: 'too-large', sizeAtMinQuality, resized: attempt > 0, ...size, original } as const;
      if (!allowResize || attempt >= MAX_RESIZE_ATTEMPTS) return tooLarge;

      scale = nextScale(scale, targetBytes, sizeAtMinQuality);
      const next = scaledSize(original.width, original.height, scale);
      // Already at the minimum size: scaling further cannot help.
      if (next.width === size.width && next.height === size.height) return tooLarge;
      size = next;
    }
  } finally {
    bitmap.close();
    // Release the canvas backing store right away.
    canvas.width = 0;
    canvas.height = 0;
  }
}
