import { test } from 'node:test';
import assert from 'node:assert/strict';
import { downloadVideo, videoDownloadLabel } from '../src/lib/videoDownload.js';

test('successful download requires a nonempty video body', async () => {
  const blob = await downloadVideo(async () => new Response('video', { headers: { 'Content-Type': 'video/mp4' } }), '/video');
  assert.equal(blob.size, 5);
});
test('401, 404, empty and HTML responses are not successful downloads', async () => {
  for (const response of [new Response('', { status: 401 }), new Response('', { status: 404 }), new Response(''), new Response('<html>', { headers: { 'Content-Type': 'text/html' } })]) {
    await assert.rejects(downloadVideo(async () => response, '/video'));
  }
});
test('network errors and aborts propagate', async () => {
  await assert.rejects(downloadVideo(async () => { throw new Error('offline'); }, '/video'));
});
test('20 total includes unavailable and failed videos without claiming they loaded', () => {
  assert.equal(videoDownloadLabel({ total: 20, done: 18, failed: 1, unavailable: 1 }), 'Yuklandi: 18/20 · Xato: 1 · Mavjud emas: 1');
  assert.equal(videoDownloadLabel({ total: 20, done: 19, unavailable: 1 }), 'Yuklandi: 19/20 · Mavjud emas: 1');
  assert.equal(videoDownloadLabel({ total: 20, done: 20 }), 'Yuklandi: 20/20');
});
