/**
 * Task 1: Plain Node.js callbacks (no flow library).
 * Route: GET /I/want/title?address=...&address=...
 */

const http = require('http');
const {
  normalizeAddress,
  extractTitle,
  fetchUrlCallback,
  buildHtml,
  getAddressesFromQuery,
} = require('./shared');

const ROUTE = '/I/want/title';

const server = http.createServer((req, res) => {
  const method = req.method;
  const url = req.url;
  const [path, queryString] = url.split('?');

  const pathNormalized = path.replace(/\/$/, '') || '/';
  if (method !== 'GET' || pathNormalized !== ROUTE) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
    return;
  }

  const rawAddresses = getAddressesFromQuery(queryString);
  if (rawAddresses.length === 0) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(buildHtml([]));
    return;
  }

  const addresses = rawAddresses.map((a) => normalizeAddress(a));
  const results = [];
  let completed = 0;
  const total = addresses.length;

  function maybeSend() {
    completed++;
    if (completed === total) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(buildHtml(results));
    }
  }

  addresses.forEach(({ display, url }, index) => {
    if (!url) {
      results[index] = { address: display, title: null };
      maybeSend();
      return;
    }
    fetchUrlCallback(url, (err, body) => {
      const title = err ? null : extractTitle(body);
      results[index] = { address: display, title: title || null };
      maybeSend();
    });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Callbacks server listening on http://localhost:${PORT}`);
});
