// serve.ts — a tiny static server for local playtesting only (not part of
// the entry: main.ts copies only game/ and screenshots/ to /output).
// Run `node serve.ts` (or `node serve.ts --port 8081`) and open
// http://localhost:8080 in desktop Chrome.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, 'game');
const port = Number(process.argv.find((a) => a.startsWith('--port='))?.split('=')[1] ?? 8080);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const file = join(root, path === '/' ? 'index.html' : path);
    if (!file.startsWith(root)) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
    console.log(`${req.method} ${path} -> 200 (${data.length} bytes)`);
  } catch {
    res.writeHead(404);
    res.end('not found');
    console.log(`${req.method} ${req.url} -> 404`);
  }
});

server.listen(port, () => {
  console.log(`Harbour City Strikers at http://localhost:${port}/`);
});
