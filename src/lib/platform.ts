import { Capacitor, registerPlugin } from '@capacitor/core';

/** True inside the Android app, false in the browser. */
export const isNativeApp = (): boolean => Capacitor.isNativePlatform();

/** Shared files go here; the folder is cleared before every share. */
const SHARE_DIR = 'shared';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      resolve(dataUrl.slice(dataUrl.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the file'));
    reader.readAsDataURL(blob);
  });
}

interface GalleryPlugin {
  saveImage(options: { data: string; fileName: string }): Promise<{ uri: string }>;
}

/** App-local plugin, see GalleryPlugin.java. */
const Gallery = registerPlugin<GalleryPlugin>('Gallery');

/**
 * Android: `<a download>` does nothing in a WebView, so the photo is saved
 * straight to Pictures/SmallPick, where the Gallery shows it.
 *
 * Android 8 and 9 need a storage permission for that, so there the photo goes
 * to the share sheet instead, which offers "Save to Files" and the like.
 */
export async function saveToGallery(blob: Blob, fileName: string): Promise<'saved' | 'shared'> {
  try {
    await Gallery.saveImage({ data: await blobToBase64(blob), fileName });
    return 'saved';
  } catch (error) {
    if ((error as { code?: string }).code !== 'UNAVAILABLE') throw error;
    await shareFile(blob, fileName);
    return 'shared';
  }
}

/**
 * Android: writes the photo to the app cache and hands it to the system share
 * sheet (messengers, mail, Drive and so on).
 *
 * The plugins are imported on demand, so the web build never loads them.
 */
export async function shareFile(blob: Blob, fileName: string): Promise<void> {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);

  // The receiving app may still be reading the previous file when share()
  // resolves, so old files are removed now rather than right after sharing.
  await Filesystem.rmdir({ path: SHARE_DIR, directory: Directory.Cache, recursive: true }).catch(() => {});

  const { uri } = await Filesystem.writeFile({
    path: `${SHARE_DIR}/${fileName}`,
    data: await blobToBase64(blob),
    directory: Directory.Cache,
    recursive: true,
  });

  try {
    await Share.share({ files: [uri], title: fileName });
  } catch (error) {
    // Closing the share sheet is not an error.
    if (!/cancel/i.test(String(error))) throw error;
  }
}
