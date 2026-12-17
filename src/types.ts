export type Status = 'ready' | 'processing' | 'done' | 'skipped' | 'too-large' | 'error';

/** Why a photo has no result. Stored as data, so it can be shown in any language. */
export type Issue =
  | { kind: 'decode' }
  | { kind: 'dimensions' }
  | { kind: 'unknown' }
  | { kind: 'too-large'; sizeAtMinQuality: number; resized: boolean };

export interface PhotoResult {
  blob: Blob;
  url: string;
  /** JPEG quality 50–100; null when the original was kept (`skipped`). */
  quality: number | null;
  width: number;
  height: number;
}

export interface PhotoItem {
  id: string;
  file: File;
  previewUrl: string;
  status: Status;
  /** The limit or an option changed after this photo was processed. */
  stale: boolean;
  result?: PhotoResult;
  /** Dimensions of the original, known once the photo has been decoded. */
  original?: { width: number; height: number };
  issue?: Issue;
}

export interface Settings {
  /** Raw text of the limit field, e.g. "2,5". */
  limitInput: string;
  allowResize: boolean;
}
