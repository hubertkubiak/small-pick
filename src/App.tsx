import { useEffect, useReducer, useRef, useState } from 'react';
import DropZone from './components/DropZone';
import LanguageSwitch from './components/LanguageSwitch';
import PhotoList from './components/PhotoList';
import SettingsBar from './components/SettingsBar';
import { useI18n } from './i18n/LanguageContext';
import { compressImage, CompressError, type CompressOptions, type CompressOutcome } from './lib/compressImage';
import { isSupportedImage, limitToBytes, parseLimit } from './lib/format';
import { isNativeApp } from './lib/platform';
import { onSharedFiles } from './lib/sharedFiles';
import { initialState, pendingItems, photosReducer } from './photosReducer';
import type { Issue, PhotoItem } from './types';

let nextId = 0;

function createItem(file: File): PhotoItem {
  // Not crypto.randomUUID(): it is missing outside secure contexts (e.g. http://192.168…).
  nextId += 1;
  return { id: `photo-${nextId}`, file, previewUrl: URL.createObjectURL(file), status: 'ready', stale: false };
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
  const i18n = useI18n();
  const { t } = i18n;
  // The queue is async: read the language from a ref so a switch mid-run applies at once.
  const i18nRef = useRef(i18n);
  i18nRef.current = i18n;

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

  // "Share → SmallPick" on Android: add the shared photos and compress them at
  // once with the current settings. The ref keeps the listener on the latest handler.
  const handleFilesRef = useRef(handleFiles);
  handleFilesRef.current = handleFiles;
  const autoCompressRef = useRef(false);
  useEffect(
    () =>
      onSharedFiles((files) => {
        autoCompressRef.current = true;
        handleFilesRef.current(files);
      }),
    [],
  );
  useEffect(() => {
    if (!autoCompressRef.current || pendingItems(state.items).length === 0) return;
    autoCompressRef.current = false;
    void handleCompress();
  }, [state.items]); // runs once the shared photos are in the list

  // New photos land below the settings, often off screen on a phone: once they
  // are rendered, glide to them. The first photo brings the list header along.
  const scrollTargetRef = useRef<string | null>(null);
  useEffect(() => {
    const target = scrollTargetRef.current && document.getElementById(scrollTargetRef.current);
    scrollTargetRef.current = null;
    if (!target) return;
    const { top, bottom } = target.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return; // already in view
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [state.items]);

  function handleFiles(files: File[]) {
    const supported = files.filter(isSupportedImage);
    setRejected(files.filter((file) => !isSupportedImage(file)).map((file) => file.name));
    if (supported.length > 0) {
      const items = supported.map(createItem);
      scrollTargetRef.current = stateRef.current.items.length === 0 ? 'results' : (items[0]?.id ?? null);
      dispatch({ type: 'add', items });
      setAnnouncement(t.announce.added(i18n.fmt.count(supported.length, t.photos)));
    }
  }

  function handleRemove(id: string) {
    const item = stateRef.current.items.find((i) => i.id === id);
    if (item) {
      revokeItemUrls(item);
      setAnnouncement(t.announce.removed(item.file.name));
    }
    dispatch({ type: 'remove', id });
  }

  function handleClear() {
    stateRef.current.items.forEach(revokeItemUrls);
    for (const item of stateRef.current.items) dispatch({ type: 'remove', id: item.id });
    setRejected([]);
    setAnnouncement(t.announce.cleared);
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
        const issue: Issue = error instanceof CompressError ? { kind: error.code } : { kind: 'unknown' };
        dispatch({ type: 'fail', id, version, issue });
        const { t: tNow, fmt } = i18nRef.current;
        setAnnouncement(tNow.announce.error(item.file.name, tNow.issue(issue, fmt)));
        continue; // one broken photo never stops the rest
      }

      const current = stateRef.current.items.find((i) => i.id === id);
      if (!current) continue; // removed while processing: ignore the result
      revokeResultUrl(current);

      if (outcome.status === 'too-large') {
        const issue = {
          kind: 'too-large',
          sizeAtMinQuality: outcome.sizeAtMinQuality,
          resized: outcome.resized,
        } as const;
        dispatch({ type: 'tooLarge', id, version, original: outcome.original, issue });
        const { t: tNow, fmt } = i18nRef.current;
        setAnnouncement(tNow.announce.tooLarge(item.file.name, tNow.issue(issue, fmt)));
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
      const { t: tNow, fmt } = i18nRef.current;
      setAnnouncement(
        outcome.status === 'skipped'
          ? tNow.announce.skipped(item.file.name)
          : tNow.announce.done(item.file.name, fmt.bytes(item.file.size), fmt.bytes(outcome.blob.size), outcome.quality),
      );
    }

    if (queue.length > 1) {
      setAnnouncement(i18nRef.current.t.announce.finished(succeeded, queue.length));
    }
  }

  return (
    <div className={isNativeApp() ? 'app app--native' : 'app'}>
      <header className="hero">
        {/* The Android app follows the phone's language instead. */}
        {!isNativeApp() && <LanguageSwitch />}
        <h1 className="hero__title">
          <span className="hero__name">SmallPick</span>
          <span className="hero__emoji" aria-hidden="true">
            🤏
          </span>
        </h1>
        <p className="hero__lead">{t.hero.lead}</p>
        <p className="privacy">{t.hero.privacy}</p>
      </header>

      <main className="layout">
        <DropZone onFiles={handleFiles} />

        {rejected.length > 0 && (
          <div className="notice notice--error notice--dismissible" role="alert">
            <p>
              {rejected.length === 1 ? t.rejected.one : t.rejected.many}
              <strong>{rejected.join(', ')}</strong>. {t.rejected.hint}
            </p>
            <button
              type="button"
              className="notice__close"
              onClick={() => setRejected([])}
              aria-label={t.rejected.close}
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

      <div className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
