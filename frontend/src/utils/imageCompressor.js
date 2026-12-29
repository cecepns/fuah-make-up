import Compressor from 'compressorjs';

const runCompressor = (file, options) =>
  new Promise((resolve, reject) => {
    new Compressor(file, {
      ...options,
      success: (result) => resolve(result),
      error: (err) => reject(err),
    });
  });

/**
 * Compresses an image silently on the frontend until it fits within maxBytes (default 400KB).
 */
export async function compressImage(file, maxBytes = 400 * 1024) {
  if (!file) return null;

  const attempts = [
    { quality: 0.82, maxWidth: 1200, maxHeight: 1600 },
    { quality: 0.68, maxWidth: 1080, maxHeight: 1440 },
    { quality: 0.55, maxWidth: 960, maxHeight: 1280 },
    { quality: 0.4, maxWidth: 800, maxHeight: 1066 },
  ];

  let compressed = file;
  for (const opts of attempts) {
    compressed = await runCompressor(file, {
      ...opts,
      mimeType: 'image/jpeg',
      convertSize: 0,
    });
    if (compressed.size <= maxBytes) break;
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '');
  return new File([compressed], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}
