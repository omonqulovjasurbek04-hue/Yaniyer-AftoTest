import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchForApi } from '../src/lib/authFetch.js';

test('configured API receives the bearer token and session cookie policy', async () => {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = (url, init) => { calls.push({ url, init }); return Promise.resolve({ ok: true }); };
  try {
    await fetchForApi('/api/content/hls/1_1/access', '/api', 'secret-token', { method: 'POST' }, 'https://site.example');
    assert.equal(calls[0].url, 'https://site.example/api/content/hls/1_1/access');
    assert.equal(calls[0].init.headers.get('Authorization'), 'Bearer secret-token');
    assert.equal(calls[0].init.credentials, 'include');
    assert.equal(calls[0].init.redirect, 'error');
  } finally { globalThis.fetch = original; }
});

test('configured absolute API origin receives credentials', async () => {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = (url, init) => { calls.push({ url, init }); return Promise.resolve({ ok: true }); };
  try {
    await fetchForApi('https://api.example/api/content/hls/1_1/access', 'https://api.example/api', 'secret-token', {}, 'https://site.example');
    assert.equal(calls[0].init.headers.get('Authorization'), 'Bearer secret-token');
    assert.equal(calls[0].init.credentials, 'include');
  } finally { globalThis.fetch = original; }
});

test('external and lookalike paths never receive API credentials', async () => {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = (url, init) => { calls.push({ url, init }); return Promise.resolve({ ok: true }); };
  try {
    for (const url of ['https://media.example/video.mp4', '/apix/video.mp4', 'https://site.example.evil.test/api/video.mp4']) {
      await fetchForApi(url, '/api', 'secret-token', {
        headers: { Authorization: 'Bearer caller-token', Cookie: 'private=1' }, credentials: 'include',
      }, 'https://site.example');
    }
    assert.equal(calls.length, 3);
    for (const { init } of calls) {
      assert.equal(init.headers.has('Authorization'), false);
      assert.equal(init.headers.has('Cookie'), false);
      assert.equal(init.credentials, 'omit');
      assert.equal(init.redirect, 'error');
    }
  } finally { globalThis.fetch = original; }
});
