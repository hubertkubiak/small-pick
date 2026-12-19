import { useState } from 'react';
import { useI18n } from '../i18n/LanguageContext';
import { formatDimensions, outputFileName } from '../lib/format';
import { isNativeApp, saveOrShare } from '../lib/platform';
import type { PhotoItem } from '../types';

interface Props {
  item: PhotoItem;
  onRemove: () => void;
}

export default function PhotoCard({ item, onRemove }: Props) {
  const { t, fmt } = useI18n();
  const [sharing, setSharing] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);
  const { file, result, status } = item;
  const downloadName = status === 'skipped' ? file.name : outputFileName(file.name, t.fileSuffix);
  const resized =
    result && item.original && (result.width !== item.original.width || result.height !== item.original.height);

  return (
    <li
      id={item.id}
      className={`card card--${status}${item.stale ? ' card--stale' : ''}`}
      aria-busy={status === 'processing'}
    >
      <div className="card__previews">
        <figure className="card__preview">
          <img src={item.previewUrl} alt={t.card.originalAlt(file.name)} />
          <figcaption>{t.card.before}</figcaption>
        </figure>
        {result && (
          <figure className="card__preview">
            <img src={result.url} alt={t.card.resultAlt(file.name)} />
            <figcaption>{t.card.after}</figcaption>
          </figure>
        )}
      </div>

      <div className="card__body">
        <div className="card__head">
          <h3 className="card__name" title={file.name}>
            {file.name}
          </h3>
          <span className={`badge badge--${status}`}>{t.card.status[status]}</span>
        </div>

        <p className="card__sizes">
          <span>{fmt.bytes(file.size)}</span>
          {result && (
            <>
              <span className="card__arrow" aria-hidden="true">
                →
              </span>
              <span className="visually-hidden">{t.card.sizeTo}</span>
              <strong>{fmt.bytes(result.blob.size)}</strong>
              {result.quality !== null && <span className="card__quality">{t.card.quality(result.quality)}</span>}
            </>
          )}
        </p>

        {item.original && (
          <p className="card__meta">
            {formatDimensions(item.original.width, item.original.height)}
            {resized && (
              <>
                {' → '}
                <strong className="card__resized">{formatDimensions(result.width, result.height)}</strong>
              </>
            )}
          </p>
        )}

        {item.issue && <p className="card__message">{t.issue(item.issue, fmt)}</p>}

        {item.stale && <p className="card__stale">{t.card.stale}</p>}

        {shareFailed && <p className="card__message">{t.card.shareError}</p>}

        <div className="card__actions">
          {result && !isNativeApp() && (
            <a className="button button--primary button--small" href={result.url} download={downloadName}>
              {t.card.download}
            </a>
          )}
          {result && isNativeApp() && (
            <button
              type="button"
              className="button button--primary button--small"
              disabled={sharing}
              onClick={async () => {
                setSharing(true);
                setShareFailed(false);
                try {
                  await saveOrShare(result.blob, downloadName);
                } catch {
                  setShareFailed(true);
                } finally {
                  setSharing(false);
                }
              }}
            >
              {t.card.saveOrShare}
            </button>
          )}
          <button
            type="button"
            className="button button--ghost button--small"
            onClick={onRemove}
            aria-label={t.card.removeLabel(file.name)}
          >
            {t.card.remove}
          </button>
        </div>
      </div>
    </li>
  );
}
