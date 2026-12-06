const path = require('node:path');
const root = path.resolve(__dirname, '..');
const frontend = path.resolve(root, '../Frontend');
const { pathToFileURL } = require('node:url');
async function main() {
  const vite = await import(pathToFileURL(path.join(frontend, 'node_modules/vite/dist/node/index.js')).href);
  const port = vite.loadEnv('development', path.resolve(root, '../Backend'), 'PORT').PORT || '5000';
  const server = await vite.createServer({
    root: path.join(root, 'www'), configFile: false, publicDir: false,
    server: { port: 5174, strictPort: true, host: 'localhost', proxy: { '/api': 'http://127.0.0.1:' + port } },
  });
  await server.listen();
  server.printUrls();
}
main().catch(err => { console.error(err.message); process.exitCode = 1; });
