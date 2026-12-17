import { formatBytes, pluralize } from '../lib/format';
import type { PhotoItem } from '../types';
import PhotoCard from './PhotoCard';

interface Props {
  items: PhotoItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

export default function PhotoList({ items, onRemove, onClear }: Props) {
  if (items.length === 0) return null;

  const hasResults = items.some((item) => item.result);
  const finished = items.filter((item) => item.status === 'done' || item.status === 'skipped');
  const before = finished.reduce((sum, item) => sum + item.file.size, 0);
  const after = finished.reduce((sum, item) => sum + (item.result?.blob.size ?? 0), 0);

  return (
    <section className="results" aria-labelledby="results-title">
      <div className="results__header">
        <div>
          <h2 id="results-title" className="results__title">
            {items.length} {pluralize(items.length, 'zdjęcie', 'zdjęcia', 'zdjęć')}
          </h2>
          {finished.length > 0 && before > after && (
            <p className="results__summary">
              Razem {formatBytes(before)} → {formatBytes(after)}, oszczędność {formatBytes(before - after)}
            </p>
          )}
        </div>
        <button type="button" className="button button--ghost button--small" onClick={onClear}>
          Wyczyść listę
        </button>
      </div>
      {hasResults && (
        <p className="notice notice--muted">
          Dane EXIF (np. data i lokalizacja) nie są zachowywane w zmniejszonym pliku.
        </p>
      )}
      <ul className="photo-list">
        {items.map((item) => (
          <PhotoCard key={item.id} item={item} onRemove={() => onRemove(item.id)} />
        ))}
      </ul>
    </section>
  );
}
