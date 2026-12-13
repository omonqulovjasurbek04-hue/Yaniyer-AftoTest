import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const backendDir = fileURLToPath(new URL('../Backend/', import.meta.url));
const backendPort = loadEnv('development', backendDir, 'PORT').PORT || '5000';

export default defineConfig({
  publicDir: false,
  plugins: [react(), {
    name: 'static-redirects',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_redirects', source: readFileSync(new URL('./public/_redirects', import.meta.url)) });
    },
  }],
  server: {
    fs: { allow: [fileURLToPath(new URL('.', import.meta.url)), fileURLToPath(new URL('../Data/web/', import.meta.url))] },
    proxy: { '/api': `http://127.0.0.1:${backendPort}` },
  },
  build: {
    sourcemap: false,
    rollupOptions: { output: { manualChunks: id => (id.replace(/\\/g, '/').endsWith('/Data/web/questions.json') ? 'questions' : undefined) } },
  },
  base: '/',
});
