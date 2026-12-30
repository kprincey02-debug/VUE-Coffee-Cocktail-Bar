const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i;
const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15MB raw selection before compression
const MAX_PNG_DATA_URL_LEN = 4_200_000; // ~3.1MB decoded, safely under 5MB server limit

function looksLikeImage(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  if (IMAGE_EXT_RE.test(file.name || '')) return true;
  return false;
}

/**
 * Validates, resizes, and compresses an image file in the browser before uploading to /api/admin/upload.
 * Produces a crisp JPEG or PNG data URL safely under the server size limit.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1400,
  quality = 0.84
): Promise<{ dataUrl: string; mimeType: string }> {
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

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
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

    // Keep PNG transparency when original is PNG and reasonably sized (e.g., logos)
    if (file.type === 'image/png' || /\.png$/i.test(file.name || '')) {
      const pngUrl = canvas.toDataURL('image/png');
      if (pngUrl.length <= MAX_PNG_DATA_URL_LEN) {
        return { dataUrl: pngUrl, mimeType: 'image/png' };
      }
    }

    let jpegUrl = canvas.toDataURL('image/jpeg', quality);
    if (jpegUrl.length > MAX_PNG_DATA_URL_LEN) {
      jpegUrl = canvas.toDataURL('image/jpeg', 0.72);
    }
    return { dataUrl: jpegUrl, mimeType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

/** Uploads a compressed image File to the authenticated Express backend and returns its public /uploads/... URL. */
export async function uploadAdminImage(file: File, token: string): Promise<string> {
  if (!token) {
    throw new Error('Please sign in again to upload photos.');
  }
  const { dataUrl, mimeType } = await compressImageFile(file);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataUrl, mimeType }),
  });

  let data: { url?: string; error?: string } = {};
  try {
    data = (await res.json()) as { url?: string; error?: string };
  } catch {
    throw new Error('Upload failed. Please try a smaller photo.');
  }

  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Photo upload failed.');
  }
  return data.url;
}
