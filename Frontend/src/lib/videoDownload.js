export async function downloadVideo(fetcher, url, signal) {
  const response = await fetcher(url, { signal });
  if (!response.ok) throw new Error(`Video HTTP ${response.status}`);
  const blob = await response.blob();
  if (!blob.size || (blob.type && !blob.type.startsWith('video/') && blob.type !== 'application/octet-stream')) {
    throw new Error('Invalid video response');
  }
  return blob;
}

export function videoDownloadLabel({ total, done = 0, failed = 0, unavailable = 0 }) {
  if (!total) return '';
  return `Yuklandi: ${done}/${total}`
    + (failed ? ` · Xato: ${failed}` : '')
    + (unavailable ? ` · Mavjud emas: ${unavailable}` : '');
}
