import { useEffect, useReducer, useRef } from 'react';
import DropZone from './components/DropZone';
import PhotoList from './components/PhotoList';
import SettingsBar from './components/SettingsBar';
import { compressImage, CompressError } from './lib/compressImage';
import { formatBytes, isSupportedImage, limitToBytes, parseLimit } from './lib/format';
import { initialState, pendingItems, photosReducer } from './photosReducer';
import type { PhotoItem } from './types';

function createItem(file: File): PhotoItem {
  return { id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file), status: 'ready', stale: false };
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

  const busy = state.items.some((item) => item.status === 'processing');
  const limitMb = parseLimit(state.settings.limitInput);

  function handleFiles(files: File[]) {
    const file = files.find(isSupportedImage);
    if (!file) return;
    // Single-photo mode: a new photo replaces the previous one.
    for (const item of stateRef.current.items) {
      revokeItemUrls(item);
      dispatch({ type: 'remove', id: item.id });
    }
    dispatch({ type: 'add', items: [createItem(file)] });
  }

  async function handleCompress() {
    if (limitMb === null) return;
    const targetBytes = limitToBytes(limitMb);
    const version = stateRef.current.settingsVersion;

    for (const item of pendingItems(stateRef.current.items)) {
      dispatch({ type: 'start', id: item.id });
      try {
        const outcome = await compressImage(item.file, { targetBytes });
        const current = stateRef.current.items.find((i) => i.id === item.id);
        if (!current) continue; // removed meanwhile
        if (current.result && current.result.url !== current.previewUrl) URL.revokeObjectURL(current.result.url);

        if (outcome.status === 'too-large') {
          dispatch({
            type: 'tooLarge',
            id: item.id,
            version,
            message: `Nawet przy najniższej jakości plik ma ${formatBytes(outcome.sizeAtMinQuality)}. Podnieś limit.`,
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
        <DropZone onFiles={handleFiles} multiple={false} />
        <SettingsBar
          settings={state.settings}
          onLimitChange={(input) => dispatch({ type: 'setLimit', input })}
          onAllowResizeChange={(value) => dispatch({ type: 'setAllowResize', value })}
          onCompress={handleCompress}
          canCompress={pendingItems(state.items).length > 0}
          busy={busy}
        />
        <PhotoList items={state.items} />
      </main>

      <footer className="footer">
        <p className="privacy">Zdjęcia są przetwarzane na Twoim urządzeniu i nigdzie nie są wysyłane.</p>
      </footer>
    </div>
  );
}
