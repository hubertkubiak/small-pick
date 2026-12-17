import { useEffect, useReducer, useRef, useState } from 'react';
import DropZone from './components/DropZone';
import PhotoList from './components/PhotoList';
import SettingsBar from './components/SettingsBar';
import { compressImage, CompressError, type CompressOptions, type CompressOutcome } from './lib/compressImage';
import { formatBytes, isSupportedImage, limitToBytes, parseLimit, pluralize } from './lib/format';
import { initialState, pendingItems, photosReducer } from './photosReducer';
import type { PhotoItem } from './types';

let nextId = 0;

function createItem(file: File): PhotoItem {
  // Not crypto.randomUUID(): it is missing outside secure contexts (e.g. http://192.168…).
  nextId += 1;
  return { id: `photo-${nextId}`, file, previewUrl: URL.createObjectURL(file), status: 'ready', stale: false };
}

function tooLargeMessage(outcome: Extract<CompressOutcome, { status: 'too-large' }>): string {
  const size = formatBytes(outcome.sizeAtMinQuality);
  if (outcome.resized) {
    return `Nawet po zmniejszeniu wymiarów plik ma ${size} przy najniższej jakości. Podnieś limit.`;
  }
  return `Nawet przy najniższej jakości plik ma ${size}. Włącz „Pozwól zmniejszyć wymiary” albo podnieś limit.`;
}

function revokeResultUrl(item: PhotoItem) {
  if (item.result && item.result.url !== item.previewUrl) URL.revokeObjectURL(item.result.url);
}

function revokeItemUrls(item: PhotoItem) {
  URL.revokeObjectURL(item.previewUrl);
  revokeResultUrl(item);
}

export default function App() {
  const [state, dispatch] = useReducer(photosReducer, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // A ref guards against a second queue starting before React re-renders.
  const runningRef = useRef(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [rejected, setRejected] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState('');

  const limitMb = parseLimit(state.settings.limitInput);

  // Release every object URL when the app unmounts.
  useEffect(() => () => stateRef.current.items.forEach(revokeItemUrls), []);

  // A file dropped next to the drop zone would make the browser open it and
  // leave the app, losing all results.
  useEffect(() => {
    const prevent = (e: DragEvent) => e.preventDefault();
    window.addEventListener('dragover', prevent);
    window.addEventListener('drop', prevent);
    return () => {
      window.removeEventListener('dragover', prevent);
      window.removeEventListener('drop', prevent);
    };
  }, []);

  function handleFiles(files: File[]) {
    const supported = files.filter(isSupportedImage);
    setRejected(files.filter((file) => !isSupportedImage(file)).map((file) => file.name));
    if (supported.length > 0) {
      dispatch({ type: 'add', items: supported.map(createItem) });
      const n = supported.length;
      setAnnouncement(`Dodano ${n} ${pluralize(n, 'zdjęcie', 'zdjęcia', 'zdjęć')}.`);
    }
  }

  function handleRemove(id: string) {
    const item = stateRef.current.items.find((i) => i.id === id);
    if (item) {
      revokeItemUrls(item);
      setAnnouncement(`Usunięto ${item.file.name}.`);
    }
    dispatch({ type: 'remove', id });
  }

  function handleClear() {
    stateRef.current.items.forEach(revokeItemUrls);
    for (const item of stateRef.current.items) dispatch({ type: 'remove', id: item.id });
    setRejected([]);
    setAnnouncement('Lista zdjęć jest pusta.');
  }

  async function handleCompress() {
    if (limitMb === null || runningRef.current) return;
    runningRef.current = true;
    try {
      const { settings, settingsVersion } = stateRef.current;
      await runQueue({ targetBytes: limitToBytes(limitMb), allowResize: settings.allowResize }, settingsVersion);
    } finally {
      runningRef.current = false;
      setProgress(null);
    }
  }

  /** Processes photos one at a time, never in parallel, to keep memory in check. */
  async function runQueue(options: CompressOptions, version: number) {
    const queue = pendingItems(stateRef.current.items).map((item) => item.id);
    let succeeded = 0;

    for (const [index, id] of queue.entries()) {
      const item = stateRef.current.items.find((i) => i.id === id);
      if (!item) continue; // removed while waiting in the queue
      setProgress({ current: index + 1, total: queue.length });
      dispatch({ type: 'start', id });

      let outcome: CompressOutcome;
      try {
        outcome = await compressImage(item.file, options);
      } catch (error) {
        const message = error instanceof CompressError ? error.message : 'Coś poszło nie tak przy tym zdjęciu.';
        dispatch({ type: 'fail', id, version, message });
        setAnnouncement(`${item.file.name}: błąd. ${message}`);
        continue; // one broken photo never stops the rest
      }

      const current = stateRef.current.items.find((i) => i.id === id);
      if (!current) continue; // removed while processing: ignore the result
      revokeResultUrl(current);

      if (outcome.status === 'too-large') {
        const message = tooLargeMessage(outcome);
        dispatch({ type: 'tooLarge', id, version, original: outcome.original, message });
        setAnnouncement(`${item.file.name}: nie mieści się w limicie. ${message}`);
        continue;
      }

      dispatch({
        type: 'finish',
        id,
        status: outcome.status,
        version,
        original: outcome.original,
        result: {
          blob: outcome.blob,
          url: outcome.status === 'skipped' ? current.previewUrl : URL.createObjectURL(outcome.blob),
          quality: outcome.quality,
          width: outcome.width,
          height: outcome.height,
        },
      });
      succeeded += 1;
      setAnnouncement(
        outcome.status === 'skipped'
          ? `${item.file.name}: mieści się w limicie, zostaje bez zmian.`
          : `${item.file.name}: ${formatBytes(item.file.size)} → ${formatBytes(outcome.blob.size)}, jakość ${outcome.quality}.`,
      );
    }

    if (queue.length > 1) {
      setAnnouncement(`Gotowe. Zmniejszono ${succeeded} z ${queue.length} zdjęć.`);
    }
  }

  return (
    <div className="app">
      <header className="hero">
        <h1 className="hero__title">Squeezel</h1>
        <p className="hero__lead">Zmniejsz zdjęcie do zadanego rozmiaru, tracąc jak najmniej jakości.</p>
        <p className="privacy">Zdjęcia są przetwarzane na Twoim urządzeniu i nigdzie nie są wysyłane</p>
      </header>

      <main className="layout">
        <DropZone onFiles={handleFiles} multiple />

        {rejected.length > 0 && (
          <div className="notice notice--error notice--dismissible" role="alert">
            <p>
              {rejected.length === 1 ? 'Ten plik nie jest obsługiwany: ' : 'Te pliki nie są obsługiwane: '}
              <strong>{rejected.join(', ')}</strong>. Dodaj zdjęcia JPEG, PNG lub WebP.
            </p>
            <button
              type="button"
              className="notice__close"
              onClick={() => setRejected([])}
              aria-label="Zamknij komunikat"
            >
              ×
            </button>
          </div>
        )}

        <SettingsBar
          settings={state.settings}
          onLimitChange={(input) => dispatch({ type: 'setLimit', input })}
          onAllowResizeChange={(value) => dispatch({ type: 'setAllowResize', value })}
          onCompress={handleCompress}
          canCompress={pendingItems(state.items).length > 0}
          progress={progress}
        />

        <PhotoList items={state.items} onRemove={handleRemove} onClear={handleClear} />
      </main>

      <footer className="footer">
        <p>
          Squeezel działa w całości w przeglądarce · <a href="https://github.com/hubertkubiak/squeezel">Kod źródłowy</a>
        </p>
      </footer>

      <div className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
