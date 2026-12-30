import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const MEDIA_PREFIX = '/media/';
const SAFE_MEDIA_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i;
const MAX_INPUT_BYTES = 15 * 1024 * 1024;
const MAX_DATA_URL_LEN = 650_000; // ~480 KB decoded, safely under Firestore 1 MB document limit
const MAX_PNG_DATA_URL_LEN = 480_000;

const mediaCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

export function isCloudMediaUrl(src?: string): boolean {
  return Boolean(src && src.startsWith(MEDIA_PREFIX));
}

export function isLegacyEphemeralUploadUrl(src?: string): boolean {
  return Boolean(src && src.startsWith('/uploads/'));
}

export function getMediaIdFromUrl(src: string): string | null {
  if (!src.startsWith(MEDIA_PREFIX)) return null;
  const id = src.slice(MEDIA_PREFIX.length).trim();
  return SAFE_MEDIA_ID_RE.test(id) ? id : null;
}

function looksLikeImage(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  if (IMAGE_EXT_RE.test(file.name || '')) return true;
  return false;
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const b64 = dataUrl.slice(commaIdx + 1);
  return Math.max(1, Math.floor((b64.length * 3) / 4));
}

/**
 * Compresses an image file in the browser so it always fits cleanly inside a single
 * permanent Cloud Firestore document (typically 60–180 KB, strictly under 480 KB).
 */
async function compressForCloudBlob(file: File): Promise<{
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
}> {
  if (!looksLikeImage(file)) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Image is too large (maximum 15 MB).');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Could not read this image. Please choose a JPG, PNG, or WebP photo.'));
      el.src = bitmapUrl;
    });

    const renderScaled = (maxDim: number, format: 'image/png' | 'image/jpeg', quality?: number) => {
      const longest = Math.max(img.width, img.height, 1);
      const scale = longest > maxDim ? maxDim / longest : 1;
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Image compression is not supported in this browser.');
      }
      ctx.drawImage(img, 0, 0, width, height);
      return canvas.toDataURL(format, quality);
    };

    // Preserve PNG transparency for small logos/graphics
    const isPng = file.type === 'image/png' || /\.png$/i.test(file.name || '');
    if (isPng) {
      for (const maxDim of [1000, 720, 512]) {
        const pngUrl = renderScaled(maxDim, 'image/png');
        if (pngUrl.length <= MAX_PNG_DATA_URL_LEN) {
          return {
            dataUrl: pngUrl,
            mimeType: 'image/png',
            sizeBytes: estimateBase64Bytes(pngUrl),
          };
        }
      }
    }

    // Progressive JPEG compression for crisp photos that stay permanently stored in Cloud
    const presets: Array<[number, number]> = [
      [1280, 0.8],
      [1100, 0.76],
      [960, 0.72],
      [800, 0.66],
      [640, 0.6],
    ];
    for (const [maxDim, quality] of presets) {
      const jpegUrl = renderScaled(maxDim, 'image/jpeg', quality);
      if (jpegUrl.length <= MAX_DATA_URL_LEN) {
        return {
          dataUrl: jpegUrl,
          mimeType: 'image/jpeg',
          sizeBytes: estimateBase64Bytes(jpegUrl),
        };
      }
    }

    throw new Error('Image is still too large after compression. Please try a simpler photo.');
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

/**
 * Permanently uploads an image into Cloud Firestore (`media_blobs/{mediaId}`).
 * Returns a short relative URL (`/media/{mediaId}`) that survives server restarts,
 * deployments, and works identically across all devices and the shared live site.
 */
export async function uploadPhotoToCloud(file: File): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error(
      'Please click "Connect Cloud (Google)" first so your uploaded photo is saved permanently.'
    );
  }

  const { dataUrl, mimeType, sizeBytes } = await compressForCloudBlob(file);
  const rand = Math.random().toString(36).slice(2, 10);
  const mediaId = `img-${Date.now()}-${rand}`;
  const virtualUrl = `${MEDIA_PREFIX}${mediaId}`;

  try {
    await setDoc(doc(db, 'media_blobs', mediaId), {
      dataUrl,
      mimeType,
      sizeBytes,
      createdAt: serverTimestamp(),
      updatedBy: uid,
    });
    mediaCache.set(mediaId, dataUrl);
    return virtualUrl;
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    if (/permission|insufficient/i.test(raw)) {
      throw new Error(
        'Cloud permission denied. Please connect with the owner Google account (kprincey02@gmail.com) and try again.'
      );
    }
    handleFirestoreError(error, OperationType.CREATE, `media_blobs/${mediaId}`);
  }
}

/** Fetches a permanently stored photo from Cloud Firestore with in-memory deduplication & caching. */
export async function resolveCloudMediaUrl(src: string): Promise<string> {
  const mediaId = getMediaIdFromUrl(src);
  if (!mediaId) return src;

  const cached = mediaCache.get(mediaId);
  if (cached) return cached;

  const pending = inFlight.get(mediaId);
  if (pending) return pending;

  const promise = getDoc(doc(db, 'media_blobs', mediaId))
    .then((snap) => {
      if (!snap.exists()) return '';
      const dataUrl = (snap.data() as { dataUrl?: unknown }).dataUrl;
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        mediaCache.set(mediaId, dataUrl);
        return dataUrl;
      }
      return '';
    })
    .catch(() => '')
    .finally(() => {
      inFlight.delete(mediaId);
    });

  inFlight.set(mediaId, promise);
  return promise;
}

export function getCachedCloudMediaUrl(src?: string): string {
  if (!src) return '';
  if (!isCloudMediaUrl(src)) return src;
  const mediaId = getMediaIdFromUrl(src);
  if (!mediaId) return '';
  return mediaCache.get(mediaId) ?? '';
}
