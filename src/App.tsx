import { useEffect, useReducer, useRef, useState } from 'react';
import DropZone from './components/DropZone';
import PhotoList from './components/PhotoList';
import SettingsBar from './components/SettingsBar';
import { compressImage, CompressError, type CompressOptions, type CompressOutcome } from './lib/compressImage';
import { formatBytes, isSupportedImage, limitToBytes, parseLimit } from './lib/format';
import { initialState, pendingItems, photosReducer } from './photosReducer';
import type { PhotoItem } from './types';

function createItem(file: File): PhotoItem {
  return { id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file), status: 'ready', stale: false };
}

function tooLargeMessage(outcome: Extract<CompressOutcome, { status: 'too-large' }>): string {
  const size = formatBytes(outcome.sizeAtMinQuality);
  if (outcome.resized) {
    return `Nawet po zmniejszeniu wymiarów plik ma ${size} przy najniższej jakości. Podnieś limit.`;
  }
  return `Nawet przy najniższej jakości plik ma ${size}. Włącz „Pozwól zmniejszyć wymiary” albo podnieś limit.`;
}

function revokeItemUrls(item: PhotoItem) {
  URL.revokeObjectURL(item.previewUrl);
  if (item.result && item.result.url !== item.previewUrl) URL.revokeObjectURL(item.result.url);
}

export default function App() {
  const [state, dispatch] = useReducer(photosReducer, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Release every object URL when the app unmounts.
  useEffect(() => () => stateRef.current.items.forEach(revokeItemUrls), []);

  // A ref guards against a second queue starting before React re-renders.
  const runningRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const limitMb = parseLimit(state.settings.limitInput);

  function handleFiles(files: File[]) {
    const items = files.filter(isSupportedImage).map(createItem);
    if (items.length > 0) dispatch({ type: 'add', items });
  }

  function handleRemove(id: string) {
    const item = stateRef.current.items.find((i) => i.id === id);
    if (item) revokeItemUrls(item);
    dispatch({ type: 'remove', id });
  }

  function handleClear() {
    for (const item of stateRef.current.items) handleRemove(item.id);
  }

  async function handleCompress() {
    if (limitMb === null || runningRef.current) return;
    runningRef.current = true;
    setBusy(true);
    try {
      const { settings, settingsVersion } = stateRef.current;
      await runQueue({ targetBytes: limitToBytes(limitMb), allowResize: settings.allowResize }, settingsVersion);
    } finally {
      runningRef.current = false;
      setBusy(false);
    }
  }

  /** Processes photos one at a time, never in parallel, to keep memory in check. */
  async function runQueue(options: CompressOptions, version: number) {
    for (const { id } of pendingItems(stateRef.current.items)) {
      const item = stateRef.current.items.find((i) => i.id === id);
      if (!item) continue; // removed while waiting in the queue
      dispatch({ type: 'start', id: item.id });
      try {
        const outcome = await compressImage(item.file, options);
        const current = stateRef.current.items.find((i) => i.id === item.id);
        if (!current) continue; // removed meanwhile
        if (current.result && current.result.url !== current.previewUrl) URL.revokeObjectURL(current.result.url);

        if (outcome.status === 'too-large') {
          dispatch({
            type: 'tooLarge',
            id: item.id,
            version,
            original: outcome.original,
            message: tooLargeMessage(outcome),
          });
        } else {
          dispatch({
            type: 'finish',
            id: item.id,
            status: outcome.status,
            version,
            result: {
              blob: outcome.blob,
              url: outcome.status === 'skipped' ? current.previewUrl : URL.createObjectURL(outcome.blob),
              quality: outcome.quality,
              width: outcome.width,
              height: outcome.height,
            },
            original: outcome.original,
          });
        }
      } catch (error) {
        const message = error instanceof CompressError ? error.message : 'Coś poszło nie tak przy tym zdjęciu.';
        dispatch({ type: 'fail', id: item.id, version, message });
      }
    }
  }

  return (
    <div className="app">
      <header className="hero">
        <h1 className="hero__title">Squeezel</h1>
        <p className="hero__lead">Zmniejsz zdjęcie do zadanego rozmiaru, tracąc jak najmniej jakości.</p>
      </header>

      <main className="layout">
        <DropZone onFiles={handleFiles} multiple />
        <SettingsBar
          settings={state.settings}
          onLimitChange={(input) => dispatch({ type: 'setLimit', input })}
          onAllowResizeChange={(value) => dispatch({ type: 'setAllowResize', value })}
          onCompress={handleCompress}
          canCompress={pendingItems(state.items).length > 0}
          busy={busy}
        />
        <PhotoList items={state.items} onRemove={handleRemove} onClear={handleClear} />
      </main>

      <footer className="footer">
        <p className="privacy">Zdjęcia są przetwarzane na Twoim urządzeniu i nigdzie nie są wysyłane.</p>
      </footer>
    </div>
  );
}
