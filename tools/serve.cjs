const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.geojson': 'application/geo+json',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
};
http
  .createServer((req, res) => {
    try {
      const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve('.' + (url === '/' ? '/index.html' : url));
      const mime = types[path.extname(file)];
      if (!mime || !file.startsWith(process.cwd() + path.sep) || !fs.statSync(file).isFile())
        throw Error();
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
      fs.createReadStream(file).pipe(res);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  })
  .listen(Number(process.env.PORT || 4173), '127.0.0.1', () =>
    console.log('SeismoNusa http://127.0.0.1:' + (process.env.PORT || 4173)),
  );
