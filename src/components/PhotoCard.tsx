import { formatBytes, formatDimensions, outputFileName } from '../lib/format';
import type { PhotoItem } from '../types';

interface Props {
  item: PhotoItem;
  onRemove: () => void;
}

const STATUS_LABEL: Record<PhotoItem['status'], string> = {
  ready: 'Gotowe do zmniejszenia',
  processing: 'Zmniejszam…',
  done: 'Zmniejszone',
  skipped: 'Mieści się w limicie',
  'too-large': 'Nie mieści się',
  error: 'Błąd',
};

export default function PhotoCard({ item, onRemove }: Props) {
  const { file, result, status } = item;
  const downloadName = status === 'skipped' ? file.name : outputFileName(file.name);

  return (
    <li className={`card card--${status}${item.stale ? ' card--stale' : ''}`} aria-busy={status === 'processing'}>
      <div className="card__previews">
        <figure className="card__preview">
          <img src={item.previewUrl} alt={`Oryginał: ${file.name}`} />
          <figcaption>Przed</figcaption>
        </figure>
        {result && (
          <figure className="card__preview">
            <img src={result.url} alt={`Wynik: ${file.name}`} />
            <figcaption>Po</figcaption>
          </figure>
        )}
      </div>

      <div className="card__body">
        <div className="card__head">
          <h3 className="card__name" title={file.name}>
            {file.name}
          </h3>
          <span className={`badge badge--${status}`}>{STATUS_LABEL[status]}</span>
        </div>

        <p className="card__sizes">
          <span>{formatBytes(file.size)}</span>
          {result && (
            <>
              <span className="card__arrow" aria-hidden="true">
                →
              </span>
              <span className="visually-hidden"> do </span>
              <strong>{formatBytes(result.blob.size)}</strong>
              {result.quality !== null && <span className="card__quality">jakość {result.quality}</span>}
            </>
          )}
        </p>

        {item.original && (
          <p className="card__meta">
            {formatDimensions(item.original.width, item.original.height)}
            {result && (result.width !== item.original.width || result.height !== item.original.height) && (
              <>
                {' → '}
                <strong className="card__resized">{formatDimensions(result.width, result.height)}</strong>
              </>
            )}
          </p>
        )}

        {item.errorMessage && <p className="card__message">{item.errorMessage}</p>}

        {item.stale && (
          <p className="card__stale">Ustawienia się zmieniły — kliknij „Zmniejsz”, aby przeliczyć.</p>
        )}

        <div className="card__actions">
          {result && (
            <a className="button button--primary button--small" href={result.url} download={downloadName}>
              Pobierz
            </a>
          )}
          <button
            type="button"
            className="button button--ghost button--small"
            onClick={onRemove}
            aria-label={`Usuń ${file.name}`}
          >
            Usuń
          </button>
        </div>
      </div>
    </li>
  );
}
