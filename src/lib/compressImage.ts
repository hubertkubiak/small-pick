import { findBestQuality, MIN_QUALITY } from './findBestQuality';

export type CompressOutcome =
  | { status: 'skipped'; blob: Blob; quality: null; width: number; height: number }
  | { status: 'done'; blob: Blob; quality: number; width: number; height: number }
  | { status: 'too-large'; sizeAtMinQuality: number; width: number; height: number };

export interface CompressOptions {
  targetBytes: number;
}

/** An error whose message is safe to show to the user (Polish). */
export class CompressError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CompressError';
  }
}

export const MSG_DECODE = 'Nie udało się odczytać zdjęcia. Plik może być uszkodzony.';
export const MSG_TOO_BIG_DIMENSIONS =
  'Przeglądarka nie poradziła sobie z tym zdjęciem — ma za duże wymiary.';

async function decode(file: File): Promise<ImageBitmap> {
  try {
    // 'from-image' applies the EXIF orientation, so phone photos stay upright.
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new CompressError(MSG_DECODE);
  }
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new CompressError(MSG_TOO_BIG_DIMENSIONS))),
      'image/jpeg',
      quality / 100,
    );
  });
}

function draw(canvas: HTMLCanvasElement, bitmap: ImageBitmap, width: number, height: number) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new CompressError(MSG_TOO_BIG_DIMENSIONS);
  // JPEG has no alpha: paint white first, or transparent areas turn black.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
}

/**
 * Compresses one photo to a JPEG of at most `targetBytes`, at the highest
 * quality that fits. Always works from the original file.
 */
export async function compressImage(file: File, { targetBytes }: CompressOptions): Promise<CompressOutcome> {
  const bitmap = await decode(file);
  const canvas = document.createElement('canvas');
  try {
    const { width, height } = bitmap;

    if (file.size <= targetBytes) {
      return { status: 'skipped', blob: file, quality: null, width, height };
    }

    draw(canvas, bitmap, width, height);
    const search = await findBestQuality((q) => toJpeg(canvas, q), targetBytes, MIN_QUALITY);

    if (search.best) {
      return { status: 'done', blob: search.best.blob, quality: search.best.quality, width, height };
    }
    return { status: 'too-large', sizeAtMinQuality: search.sizeAtMinQuality ?? 0, width, height };
  } finally {
    bitmap.close();
    // Release the canvas backing store right away.
    canvas.width = 0;
    canvas.height = 0;
  }
}
