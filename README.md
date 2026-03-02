# Caremerge / Careaxiom Coding Test

This is my solution for the Caremerge test. The idea is to hit one route with a bunch of URLs in the query string and get back an HTML page that lists each site’s `<title>`. I did it in four ways so you can compare the different control-flow styles.

- **Task 1 – Callbacks:** `server-callbacks.js` (plain Node, no flow library)
- **Task 2 – async.js:** `server-async.js`
- **Task 3 – Promises:** `server-promises.js`
- **Bonus – Streams:** `server-streams.js` (RxJS)

Shared logic (fetching, title parsing, HTML) lives in `shared.js` so the servers only differ in how they handle async.

---

## Getting started

Install deps:

```bash
npm install
```

Then run whichever server you want. They’re on different ports so you can run more than one at a time if you like:

```bash
npm run start:callbacks   # 3000
npm run start:async       # 3001
npm run start:promises    # 3002
npm run start:streams     # 3003
```

If a port is already in use you can do `PORT=3090 npm run start:callbacks` (or any free port).

---

## How to use it

The only route that does anything is **GET /I/want/title** (trailing slash is fine too). Pass one or more `address` params, e.g.:

`/I/want/title/?address=google.com&address=www.dawn.com/events/`

You get back an HTML page with a list of those addresses and their page titles. If a fetch fails (bad host, timeout, etc.) that line shows `NO RESPONSE` instead of a title. Any other path returns 404.

---

## Quick test

```bash
curl "http://localhost:3000/I/want/title/?address=google.com&address=www.dawn.com/events/"
```

You should see something like:

```html
<li> google.com - "Google" </li>
<li> www.dawn.com/events/ - "Events - DAWN.COM" </li>
```

To check the error case, try an invalid address:

```bash
curl "http://localhost:3000/I/want/title/?address=asdasdasd"
```

That should give you `asdasdasd - NO RESPONSE` in the list.
