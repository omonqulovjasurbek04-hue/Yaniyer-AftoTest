export const VIDEO_QUALITY_KEY = 'avtotest-video-quality';
export const VIDEO_QUALITIES = [360, 480, 720, 1280];

export function preferredVideoQuality(storage) {
  try {
    const value = (storage ?? globalThis.localStorage).getItem(VIDEO_QUALITY_KEY);
    return VIDEO_QUALITIES.some(height => String(height) === value) ? value : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveVideoQuality(value, storage) {
  if (value !== 'auto' && !VIDEO_QUALITIES.some(height => String(height) === value)) return;
  try { (storage ?? globalThis.localStorage).setItem(VIDEO_QUALITY_KEY, value); } catch { /* Playback still works without storage. */ }
}

export function effectiveVideoQuality(preference, available) {
  if (preference === 'auto' || !available.length) return 'auto';
  const requested = Number(preference);
  if (!VIDEO_QUALITIES.includes(requested)) return 'auto';
  if (available.includes(requested)) return preference;
  const lower = available.filter(height => height < requested);
  return String(lower.length ? Math.max(...lower) : Math.min(...available));
}

export function videoSource(playback, preference) {
  if (playback.type !== 'hls') return { src: playback.src, type: playback.type || 'video/mp4', quality: 'original' };
  const quality = effectiveVideoQuality(preference, playback.qualities);
  return {
    src: quality === 'auto' ? playback.src : new URL(`${quality}p/index.m3u8`, playback.src).toString(),
    type: 'application/x-mpegURL',
    quality,
  };
}
