import assert from 'node:assert/strict';
import test from 'node:test';
import { effectiveVideoQuality, preferredVideoQuality, saveVideoQuality, videoSource, VIDEO_QUALITY_KEY } from '../src/lib/videoQuality.js';

test('saved quality persists and unavailable quality falls back without changing the preference', () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  saveVideoQuality('720', storage);
  assert.equal(data.get(VIDEO_QUALITY_KEY), '720');
  assert.equal(preferredVideoQuality(storage), '720');
  assert.equal(effectiveVideoQuality(preferredVideoQuality(storage), [360, 480]), '480');
  assert.equal(effectiveVideoQuality(preferredVideoQuality(storage), [360, 720]), '720');
  assert.equal(preferredVideoQuality(storage), '720');
});

test('HLS uses the selected rendition and MP4 keeps its original source', () => {
  const hls = { type: 'hls', src: 'https://example.test/play/signed/master.m3u8', qualities: [360, 480, 720] };
  assert.equal(videoSource(hls, '480').src, 'https://example.test/play/signed/480p/index.m3u8');
  assert.equal(videoSource(hls, 'auto').src, hls.src);
  const mp4 = { type: 'mp4', src: 'https://example.test/mp4/signed', qualities: [] };
  assert.equal(videoSource(mp4, '720').src, mp4.src);
  assert.equal(videoSource(mp4, '720').quality, 'original');
});

test('blocked browser storage does not prevent playback', () => {
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(preferredVideoQuality(blocked), 'auto');
  assert.doesNotThrow(() => saveVideoQuality('360', blocked));
});
