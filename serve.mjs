// Tiny static server, no dependencies.
//   node serve.mjs          -> http://localhost:8080 (camera works on this laptop)
//   node serve.mjs --https  -> https://<laptop-ip>:8443 for phones on the same Wi-Fi/hotspot
// Phones only allow the camera over HTTPS. For --https, create a self-signed
// certificate once (Git Bash):
//   openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 30 -subj "/CN=signbridge"
// The phone will warn about the certificate: tap "Advanced" -> "Proceed".
import http from 'node:http';
import https from 'node:https';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { networkInterfaces } from 'node:os';
import { handleApi } from './auth-api.mjs';

const root = import.meta.dirname;
const useHttps = process.argv.includes('--https');
const port = Number(process.env.PORT) || (useHttps ? 8443 : 8080);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.task': 'application/octet-stream', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.webm': 'video/webm' };

async function handle(req, res) {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (await handleApi(req, res, url)) return;
  const file = normalize(join(root, url === '/' ? 'index.html' : url));
  if (!file.startsWith(root) || file.includes('backup-before-claude') || file.startsWith(join(root, 'data')) || /\.(pem|tmp|db|db-wal|db-shm)$/.test(file)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    const type = types[extname(file)] || 'application/octet-stream';
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (range) { // Safari needs byte ranges to play videos
      const start = range[1] ? Number(range[1]) : 0, end = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      res.end(req.method === 'HEAD' ? undefined : body.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404).end('Not found'); }
}

let server;
if (useHttps) {
  if (!existsSync(join(root, 'cert.pem'))) { console.error('cert.pem / key.pem missing. See the comment at the top of serve.mjs.'); process.exit(1); }
  server = https.createServer({ key: readFileSync(join(root, 'key.pem')), cert: readFileSync(join(root, 'cert.pem')) }, handle);
} else server = http.createServer(handle);

server.listen(port, () => {
  const proto = useHttps ? 'https' : 'http';
  console.log(`Murafiqi running at ${proto}://localhost:${port}`);
  for (const nets of Object.values(networkInterfaces()))
    for (const n of nets) if (n.family === 'IPv4' && !n.internal) console.log(`  on the network: ${proto}://${n.address}:${port}`);
});
