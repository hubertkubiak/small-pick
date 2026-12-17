import { DEFAULT_LIMIT_MB } from './lib/format';
import type { Issue, PhotoItem, PhotoResult, Settings } from './types';

export interface PhotosState {
  items: PhotoItem[];
  settings: Settings;
  /** Bumped on every change of the limit or an option. */
  settingsVersion: number;
}

export type PhotosAction =
  | { type: 'add'; items: PhotoItem[] }
  | { type: 'remove'; id: string }
  | { type: 'setLimit'; input: string }
  | { type: 'setAllowResize'; value: boolean }
  | { type: 'start'; id: string }
  | {
      type: 'finish';
      id: string;
      status: 'done' | 'skipped';
      result: PhotoResult;
      original: { width: number; height: number };
      /** settingsVersion the photo was processed with. */
      version: number;
    }
  | {
      type: 'tooLarge';
      id: string;
      issue: Extract<Issue, { kind: 'too-large' }>;
      original: { width: number; height: number };
      version: number;
    }
  | { type: 'fail'; id: string; issue: Issue; version: number };

export const initialState: PhotosState = {
  items: [],
  settings: { limitInput: String(DEFAULT_LIMIT_MB), allowResize: false },
  settingsVersion: 0,
};

/** Photos that already have an outcome become stale when settings change. */
function markStale(items: PhotoItem[]): PhotoItem[] {
  return items.map((item) =>
    item.status === 'ready' || item.status === 'processing' || item.stale ? item : { ...item, stale: true },
  );
}

function update(state: PhotosState, id: string, patch: (item: PhotoItem) => PhotoItem): PhotosState {
  // A photo removed while it was processing is simply not found: its result is ignored.
  if (!state.items.some((item) => item.id === id)) return state;
  return { ...state, items: state.items.map((item) => (item.id === id ? patch(item) : item)) };
}

export function photosReducer(state: PhotosState, action: PhotosAction): PhotosState {
  switch (action.type) {
    case 'add':
      return { ...state, items: [...state.items, ...action.items] };

    case 'remove':
      return { ...state, items: state.items.filter((item) => item.id !== action.id) };

    case 'setLimit':
      if (action.input === state.settings.limitInput) return state;
      return {
        ...state,
        settings: { ...state.settings, limitInput: action.input },
        settingsVersion: state.settingsVersion + 1,
        items: markStale(state.items),
      };

    case 'setAllowResize':
      if (action.value === state.settings.allowResize) return state;
      return {
        ...state,
        settings: { ...state.settings, allowResize: action.value },
        settingsVersion: state.settingsVersion + 1,
        items: markStale(state.items),
      };

    case 'start':
      return update(state, action.id, (item) => ({ ...item, status: 'processing', issue: undefined }));

    case 'finish':
      return update(state, action.id, (item) => ({
        ...item,
        status: action.status,
        result: action.result,
        original: action.original,
        issue: undefined,
        stale: action.version !== state.settingsVersion,
      }));

    case 'tooLarge':
    case 'fail':
      return update(state, action.id, (item) => ({
        ...item,
        status: action.type === 'fail' ? 'error' : 'too-large',
        result: undefined,
        ...(action.type === 'tooLarge' ? { original: action.original } : {}),
        issue: action.issue,
        stale: action.version !== state.settingsVersion,
      }));
  }
}

/** Photos that "Zmniejsz" should (re)process. */
export function pendingItems(items: PhotoItem[]): PhotoItem[] {
  return items.filter((item) => item.status === 'ready' || (item.stale && item.status !== 'processing'));
}
