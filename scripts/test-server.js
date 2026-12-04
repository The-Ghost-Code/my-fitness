const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const files = new Map([
  ['index.html', 'text/html'], ['app.css', 'text/css'],
  ['storage.js', 'text/javascript'], ['tracker.js', 'text/javascript'], ['routines.js', 'text/javascript'],
  ['profile.js', 'text/javascript'], ['timer.js', 'text/javascript'], ['reminders.js', 'text/javascript'], ['sw.js', 'text/javascript'],
  ['supplement-catalog.js', 'text/javascript'], ['supplements.js', 'text/javascript'],
  ['manifest.webmanifest', 'application/manifest+json'],
  ['icon-192.png', 'image/png'], ['icon-512.png', 'image/png']
]);
const root = path.join(__dirname, '..');
let upgradeReady = false;

http.createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1:8017');
  if (url.pathname === '/upgrade/release' && request.method === 'POST') {
    upgradeReady = true;
    response.writeHead(204).end();
    return;
  }
  const file = url.pathname.replace(/^\/(my-fitness|upgrade)\//, '') || 'index.html';
  if (!files.has(file)) {
    response.writeHead(404).end();
    return;
  }
  const source = fs.readFileSync(path.join(root, file));
  const content = url.pathname === '/upgrade/sw.js' && upgradeReady ?
    source.toString().replace(/(const CACHE = CACHE_PREFIX \+ )'v\d+'/u, "$1'next-test'") : source;
  response.writeHead(200, { 'Content-Type': files.get(file), 'Cache-Control': 'no-store' });
  response.end(content);
}).listen(8017, '127.0.0.1');
