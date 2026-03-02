/**
 * Shared helpers: URL normalization, title extraction, HTML rendering.
 * Used by all server implementations.
 */

const http = require('http');
const https = require('https');

/**
 * Normalize address for display (as shown in response) and for fetching.
 * @param {string} raw - Raw query param value
 * @returns {{ display: string, url: string }}
 */
function normalizeAddress(raw) {
  const display = (raw || '').trim();
  let url = display;
  if (!url) return { display: url, url: '' };
  if (!/^https?:\/\//i.test(url)) {
    url = 'http://' + url;
  }
  return { display, url };
}

/**
 * Extract text inside <title>...</title> from HTML (case-insensitive, first match).
 * @param {string} html
 * @returns {string}
 */
function extractTitle(html) {
  if (!html || typeof html !== 'string') return '';
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? match[1].trim() : '';
}

/**
 * Fetch URL and return body via callback (plain Node, no flow lib).
 * Follows up to 5 redirects.
 * @param {string} url - Full URL to fetch
 * @param {function(Error|null, string)} callback - (err, body)
 */
function fetchUrlCallback(url, callback) {
  const timeout = 10000;
  let redirects = 0;
  const maxRedirects = 5;

  function doGet(targetUrl) {
    let done = false;
    function once(err, body) {
      if (done) return;
      done = true;
      callback(err, body);
    }
    const protocol = targetUrl.startsWith('https') ? https : http;
    const req = protocol.get(targetUrl, { timeout }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        redirects++;
        if (redirects > maxRedirects) {
          return once(new Error('Too many redirects'), null);
        }
        req.removeAllListeners();
        req.destroy();
        const next = new URL(res.headers.location, targetUrl).href;
        return doGet(next);
      }
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => once(null, Buffer.concat(chunks).toString('utf8')));
    });
    req.on('error', (err) => once(err, null));
    req.on('timeout', () => {
      req.removeAllListeners();
      req.destroy();
      once(new Error('timeout'), null);
    });
  }
  doGet(url);
}

/**
 * Build HTML response body from list of { address, title }.
 * title is null/empty for NO RESPONSE.
 */
function buildHtml(results) {
  const items = results
    .map(({ address, title }) => {
      const text = title ? `"${escapeHtml(title)}"` : 'NO RESPONSE';
      return `<li> ${escapeHtml(address)} - ${text} </li>`;
    })
    .join('\n       ');
  return `<!DOCTYPE html>
<html>
<head></head>
<body>
    <h1> Following are the titles of given websites: </h1>
    <ul>
       ${items}
    </ul>
</body>
</html>`;
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Parse query string and return array of address param values (all occurrences).
 */
function getAddressesFromQuery(queryString) {
  if (!queryString) return [];
  const params = new URLSearchParams(queryString);
  return params.getAll('address').filter(Boolean);
}

module.exports = {
  normalizeAddress,
  extractTitle,
  fetchUrlCallback,
  buildHtml,
  getAddressesFromQuery,
};
