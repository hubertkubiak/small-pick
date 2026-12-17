import { describe, expect, it } from 'vitest';
import { initialState, pendingItems, photosReducer, type PhotosState } from './photosReducer';
import type { PhotoItem, PhotoResult } from './types';

function photo(id: string, patch: Partial<PhotoItem> = {}): PhotoItem {
  return {
    id,
    file: new File([new Uint8Array(10)], `${id}.jpg`, { type: 'image/jpeg' }),
    previewUrl: `blob:${id}`,
    status: 'ready',
    stale: false,
    ...patch,
  };
}

const original = { width: 10, height: 10 };
const result: PhotoResult = { blob: new Blob(['x']), url: 'blob:r', quality: 90, width: 10, height: 10 };

function withItems(...items: PhotoItem[]): PhotosState {
  return photosReducer(initialState, { type: 'add', items });
}

describe('photosReducer', () => {
  it('starts with a 10 MB limit and resizing turned off', () => {
    expect(initialState.settings).toEqual({ limitInput: '10', allowResize: false });
  });

  it('marks processed photos as stale after the limit changes', () => {
    const state = withItems(
      photo('done', { status: 'done', result }),
      photo('skipped', { status: 'skipped', result }),
      photo('big', { status: 'too-large' }),
      photo('broken', { status: 'error' }),
      photo('new'),
    );
    const next = photosReducer(state, { type: 'setLimit', input: '5' });

    expect(next.settings.limitInput).toBe('5');
    expect(next.items.map((i) => [i.id, i.stale])).toEqual([
      ['done', true],
      ['skipped', true],
      ['big', true],
      ['broken', true],
      ['new', false],
    ]);
    // The old result stays visible until it is recomputed.
    expect(next.items[0]!.result).toBe(result);
  });

  it('marks processed photos as stale after the resize option changes', () => {
    const state = withItems(photo('done', { status: 'done', result }));
    const next = photosReducer(state, { type: 'setAllowResize', value: true });
    expect(next.items[0]!.stale).toBe(true);
  });

  it('does nothing when the limit is set to the same value', () => {
    const state = withItems(photo('done', { status: 'done', result }));
    expect(photosReducer(state, { type: 'setLimit', input: '10' })).toBe(state);
  });

  it('clears the stale flag when a photo is recomputed with current settings', () => {
    let state = withItems(photo('a', { status: 'done', result }));
    state = photosReducer(state, { type: 'setLimit', input: '5' });
    state = photosReducer(state, { type: 'start', id: 'a' });
    state = photosReducer(state, {
      type: 'finish',
      id: 'a',
      status: 'done',
      result,
      original,
      version: state.settingsVersion,
    });
    expect(state.items[0]!.stale).toBe(false);
    expect(state.items[0]!.status).toBe('done');
  });

  it('keeps a result stale when settings changed during processing', () => {
    let state = withItems(photo('a'));
    const version = state.settingsVersion;
    state = photosReducer(state, { type: 'start', id: 'a' });
    state = photosReducer(state, { type: 'setLimit', input: '3' });
    state = photosReducer(state, { type: 'finish', id: 'a', status: 'done', result, original, version });
    expect(state.items[0]!.stale).toBe(true);
  });

  it('ignores the result of a photo removed while processing', () => {
    let state = withItems(photo('a'), photo('b'));
    state = photosReducer(state, { type: 'start', id: 'a' });
    state = photosReducer(state, { type: 'remove', id: 'a' });
    const next = photosReducer(state, { type: 'finish', id: 'a', status: 'done', result, original, version: 0 });
    expect(next).toBe(state);
    expect(next.items.map((i) => i.id)).toEqual(['b']);
  });

  it('selects ready and stale photos for processing', () => {
    const items = [
      photo('ready'),
      photo('fresh', { status: 'done', result }),
      photo('stale', { status: 'done', result, stale: true }),
      photo('busy', { status: 'processing', stale: true }),
    ];
    expect(pendingItems(items).map((i) => i.id)).toEqual(['ready', 'stale']);
  });
});
