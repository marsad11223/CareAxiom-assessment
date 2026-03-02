/**
 * BONUS: Streams / reactive (RxJS).
 * Route: GET /I/want/title?address=...&address=...
 */

const http = require('http');
const { from, of } = require('rxjs');
const { map, catchError } = require('rxjs/operators');
const { forkJoin } = require('rxjs');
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

  const streams = addresses.map(({ display, url }) => {
    if (!url) {
      return of({ address: display, title: null });
    }
    return from(fetchUrlPromise(url)).pipe(
      map((body) => ({ address: display, title: extractTitle(body) || null })),
      catchError(() => of({ address: display, title: null }))
    );
  });

  forkJoin(streams).subscribe({
    next: (results) => {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(buildHtml(results));
    },
    error: () => {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Server Error');
    },
  });
});

const PORT = process.env.PORT || 3003;
server.listen(PORT, () => {
  console.log(`Streams (RxJS) server listening on http://localhost:${PORT}`);
});
