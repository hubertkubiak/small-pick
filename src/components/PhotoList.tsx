import { useI18n } from '../i18n/LanguageContext';
import type { PhotoItem } from '../types';
import PhotoCard from './PhotoCard';

interface Props {
  items: PhotoItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

export default function PhotoList({ items, onRemove, onClear }: Props) {
  const { t, fmt } = useI18n();
  if (items.length === 0) return null;

  const hasResults = items.some((item) => item.result);
  const finished = items.filter((item) => item.status === 'done' || item.status === 'skipped');
  const before = finished.reduce((sum, item) => sum + item.file.size, 0);
  const after = finished.reduce((sum, item) => sum + (item.result?.blob.size ?? 0), 0);

  return (
    <section id="results" className="results" aria-labelledby="results-title">
      <div className="results__header">
        <div>
          <h2 id="results-title" className="results__title">
            {fmt.count(items.length, t.photos)}
          </h2>
          {finished.length > 0 && before > after && (
            <p className="results__summary">
              {t.list.summary(fmt.bytes(before), fmt.bytes(after), fmt.bytes(before - after))}
            </p>
          )}
        </div>
        <button type="button" className="button button--ghost button--small" onClick={onClear}>
          {t.list.clear}
        </button>
      </div>
      {hasResults && (
        <p className="notice notice--muted">{t.list.exifNotice}</p>
      )}
      <ul className="photo-list">
        {items.map((item) => (
          <PhotoCard key={item.id} item={item} onRemove={() => onRemove(item.id)} />
        ))}
      </ul>
    </section>
  );
}
