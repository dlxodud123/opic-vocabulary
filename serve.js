const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };

http.createServer((request, response) => {
  const requestPath = decodeURIComponent(request.url.split('?')[0]);
  const filePath = path.resolve(root, requestPath === '/' ? 'index.html' : `.${requestPath}`);
  if (!filePath.startsWith(root)) { response.writeHead(403); response.end('Forbidden'); return; }
  fs.readFile(filePath, (error, data) => {
    response.writeHead(error ? 404 : 200, { 'Content-Type': types[path.extname(filePath)] || 'text/plain; charset=utf-8' });
    response.end(error ? 'Not found' : data);
  });
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'));
