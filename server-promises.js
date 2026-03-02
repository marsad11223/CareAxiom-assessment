/**
 * Task 3: Promises (native Promise).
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

function fetchUrlPromise(url) {
  return new Promise((resolve, reject) => {
    fetchUrlCallback(url, (err, body) => {
      if (err) reject(err);
      else resolve(body);
    });
  });
}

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

  const promises = addresses.map(({ display, url }) => {
    if (!url) {
      return Promise.resolve({ address: display, title: null });
    }
    return fetchUrlPromise(url)
      .then((body) => ({ address: display, title: extractTitle(body) || null }))
      .catch(() => ({ address: display, title: null }));
  });

  Promise.all(promises)
    .then((results) => {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(buildHtml(results));
    })
    .catch(() => {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Server Error');
    });
});

const PORT = process.env.PORT || 3002;
server.listen(PORT, () => {
  console.log(`Promises server listening on http://localhost:${PORT}`);
});
