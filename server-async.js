/**
 * Task 2: Control flow via async.js (mapLimit / each).
 * Route: GET /I/want/title?address=...&address=...
 */

const http = require('http');
const async = require('async');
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

  async.map(
    addresses,
    (item, cb) => {
      const { display, url } = item;
      if (!url) {
        return cb(null, { address: display, title: null });
      }
      fetchUrlCallback(url, (err, body) => {
        const title = err ? null : extractTitle(body);
        cb(null, { address: display, title: title || null });
      });
    },
    (err, results) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Internal Server Error');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(buildHtml(results));
    }
  );
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Async.js server listening on http://localhost:${PORT}`);
});
