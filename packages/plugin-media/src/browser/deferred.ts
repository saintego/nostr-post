/**
 * Files kept on the device instead of uploaded, for an app that sends them itself (a private
 * chat encrypts them first). The input's `defer` mode puts them here; the app reads them back by
 * their local URL. Module state: shared by every input on the page.
 */

import { rememberMediaFile } from '../mediaFiles';

const files = new Map<string, File>();

/**
 * Keeps the file and gives its local URL. The URL ends with the file's name (`#photo.jpg`), so
 * whatever shows URLs by their extension shows it as a photo or a video.
 */
export function deferFile(file: File): string {
  const url = `${URL.createObjectURL(file)}#${encodeURIComponent(file.name || 'file')}`;
  files.set(url, file);
  rememberMediaFile({ url, type: file.type, size: file.size });
  return url;
}

/** The file kept under this URL, if it is one */
export const deferredFile = (url: string): File | undefined => files.get(url);

/** Forgets the file (sent or removed) */
export function releaseDeferred(url: string): void {
  if (!files.delete(url)) return;
  URL.revokeObjectURL(url.replace(/#.*$/, ''));
}
