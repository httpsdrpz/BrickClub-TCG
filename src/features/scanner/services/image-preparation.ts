import { inspectImageHeader, validateImageDimensions } from './image-header';
export { MAX_SCANNER_PIXELS } from './image-header';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { Image } from 'react-native';
import type { PreparedCardImage } from '../types';

// Only exact camera outputs registered by this flow may ever be deleted.
const ownedPhotos = new Set<string>();
const livePhotos = new Set<string>();
function localCacheFile(uri: string) {
  if (typeof uri !== 'string' || uri.length > 4096) throw new Error('Fotografia local inválida.');
  const url = new URL(uri);
  const path = decodeURIComponent(url.pathname);
  const cache = decodeURIComponent(new URL(Paths.cache.uri).pathname).replace(/\/?$/, '/');
  if (url.protocol !== 'file:' || url.hostname || url.search || url.hash || !path.startsWith(cache)
    || path.includes('\\') || path.includes(String.fromCharCode(0)) || path.split('/').some(part => part === '.' || part === '..')
    || !/\.(jpe?g|png)$/i.test(path)) throw new Error('Use uma fotografia temporária criada pela câmera deste aplicativo.');
  return new File(url.href);
}

export function trackCameraPhoto(uri: string) {
  const file = localCacheFile(uri);
  const directory = new Directory(Paths.cache, 'brick-scanner-v1');
  directory.create({ intermediates: true, idempotent: true });
  const extension = /\.png$/i.test(file.uri) ? 'png' : 'jpg';
  // A scoped directory permits safe cleanup after a process crash, without touching other cache files.
  file.moveSync(new File(directory, `${Date.now()}-${randomUUID()}.${extension}`));
  ownedPhotos.add(file.uri);
  livePhotos.add(file.uri);
  return file.uri;
}

export async function cleanupAbandonedPhotos(now = Date.now()): Promise<void> {
  try {
    const directory = new Directory(Paths.cache, 'brick-scanner-v1');
    if (!directory.exists) return;
    for (const file of directory.list()) {
      if (!(file instanceof File) || livePhotos.has(file.uri)) continue;
      const name = decodeURIComponent(new URL(file.uri).pathname).split('/').pop() ?? '';
      const match = /^(\d{13})-[a-f0-9-]+\.(jpg|png)$/i.exec(name);
      if (match && now - Number(match[1]) >= 24 * 60 * 60 * 1000) { localCacheFile(file.uri).delete(); ownedPhotos.delete(file.uri); }
    }
  } catch { /* Cache cleanup is retryable and never logs image paths. */ }
}

export async function discardCameraPhoto(uri: string): Promise<boolean> {
  try {
    const file = localCacheFile(uri);
    if (!ownedPhotos.has(file.uri)) return false;
    livePhotos.delete(file.uri);
    if (file.exists) file.delete();
    ownedPhotos.delete(file.uri);
    return true;
  } catch { return false; } // Keep registered ownership so cleanup can be retried; never log paths.
}

/** No upload, EXIF extraction, crop, base64 conversion or claim of card detection. */
export async function prepareCardImage(imageUri: string): Promise<PreparedCardImage> {
  const file = localCacheFile(imageUri);
  if (!file.exists || !Number.isFinite(file.size) || file.size <= 0 || file.size > 20 * 1024 * 1024) throw new Error('A fotografia está indisponível ou é muito grande. Tire outra foto.');
  const handle = file.open(FileMode.ReadOnly);
  let header: Uint8Array;
  try { header = await handle.readBytes(Math.min(file.size,256*1024)); } finally { handle.close(); }
  const metadata=inspectImageHeader(header);
  const { width, height } = await Image.getSize(file.uri);
  validateImageDimensions(width,height);
  if(!((width===metadata.width&&height===metadata.height)||(width===metadata.height&&height===metadata.width)))throw new Error('As dimensões da imagem são inconsistentes.');
  return { uri: file.uri, width, height, sizeBytes: file.size, mimeType: metadata.mimeType, temporary: true, cropped: false };
}
