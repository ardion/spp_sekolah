// Server preview lokal: meniru rewrite Vercel (/portal → index.html).
//   node dev/serve.js        → dev/build (backend tiruan), port 8765
//   node dev/serve.js live   → web/ (API Apps Script asli), port 8766
const http = require('http');
const fs = require('fs');
const path = require('path');

const live = process.argv[2] === 'live';
const root = live ? path.join(__dirname, '..', 'web') : path.join(__dirname, 'build');
const port = live ? 8766 : 8765;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/' || /^\/portal\/?$/.test(p)) p = '/index.html';
  const file = path.join(root, path.normalize(p));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    return res.end('404');
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log('http://localhost:' + port));
