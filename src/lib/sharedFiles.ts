import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { isNativeApp } from './platform';

/** A photo shared to the app, as reported by the native SharedFiles plugin. */
interface SharedFile {
  uri: string; // content://…
  name: string;
  type: string | null;
}

interface SharedFilesPlugin {
  addListener(
    eventName: 'filesShared',
    listener: (event: { files: SharedFile[] }) => void,
  ): Promise<PluginListenerHandle>;
}

// Implemented in android/app/src/main/java/…/SharedFilesPlugin.java.
const SharedFiles = registerPlugin<SharedFilesPlugin>('SharedFiles');

/** Reads a shared photo through Capacitor's local server, which serves content:// addresses. */
async function toFile({ uri, name, type }: SharedFile): Promise<File | null> {
  try {
    const response = await fetch(Capacitor.convertFileSrc(uri));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    return new File([blob], name, { type: type ?? blob.type });
  } catch (error) {
    console.warn(`Could not read the shared file ${name}`, error);
    return null;
  }
}

/**
 * Calls `onFiles` with the photos shared to the Android app ("Share → SmallPick"),
 * including any shared before the app finished starting. Does nothing on the web.
 * Returns a function that stops listening.
 */
export function onSharedFiles(onFiles: (files: File[]) => void): () => void {
  if (!isNativeApp()) return () => {};

  let handle: PluginListenerHandle | undefined;
  let stopped = false;
  void SharedFiles.addListener('filesShared', async ({ files }) => {
    const loaded = (await Promise.all(files.map(toFile))).filter((file): file is File => file !== null);
    if (loaded.length > 0) onFiles(loaded);
  }).then((h) => {
    if (stopped) void h.remove();
    else handle = h;
  });

  return () => {
    stopped = true;
    void handle?.remove();
  };
}
