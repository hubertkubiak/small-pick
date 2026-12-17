import type { PhotoItem } from '../types';
import PhotoCard from './PhotoCard';

interface Props {
  items: PhotoItem[];
}

export default function PhotoList({ items }: Props) {
  if (items.length === 0) return null;
  const hasResults = items.some((item) => item.result);

  return (
    <section className="results" aria-labelledby="results-title">
      <h2 id="results-title" className="results__title">
        Zdjęcia
      </h2>
      {hasResults && (
        <p className="notice notice--muted">
          Dane EXIF (np. data i lokalizacja) nie są zachowywane w zmniejszonym pliku.
        </p>
      )}
      <ul className="photo-list">
        {items.map((item) => (
          <PhotoCard key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}
