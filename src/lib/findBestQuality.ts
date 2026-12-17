export type Encode = (quality: number) => Promise<Blob>;

export interface SearchResult {
  /** null = nothing fits, even at the lowest quality. */
  best: { blob: Blob; quality: number } | null;
  /** Size at the lowest quality; set when `best` is null. */
  sizeAtMinQuality: number | null;
}

export const MIN_QUALITY = 50;
export const MAX_QUALITY = 100;

/**
 * Binary search for the highest integer quality whose encoded size is at most
 * `targetBytes`. Pure: knows nothing about Canvas, so it can be tested with a
 * fake `encode`. The best fitting blob is kept, so the winner is never encoded
 * twice. For the 50–100 range it calls `encode` at most 6 times.
 */
export async function findBestQuality(
  encode: Encode,
  targetBytes: number,
  minQuality: number = MIN_QUALITY,
  maxQuality: number = MAX_QUALITY,
): Promise<SearchResult> {
  let lo = Math.round(minQuality);
  let hi = Math.round(maxQuality);
  let best: SearchResult['best'] = null;
  let sizeAtMinQuality: number | null = null;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const blob = await encode(mid);
    if (mid === minQuality) sizeAtMinQuality = blob.size;

    if (blob.size <= targetBytes) {
      best = { blob, quality: mid };
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (best) return { best, sizeAtMinQuality: null };

  // With floor() the search always ends on minQuality when nothing fits,
  // but stay safe if the bounds ever change.
  if (sizeAtMinQuality === null) {
    sizeAtMinQuality = (await encode(minQuality)).size;
  }
  return { best: null, sizeAtMinQuality };
}
