const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const compression = require('compression');
const cors = require('cors');
const { getRedirect, getSeo, injectSeo, normalizePathname } = require('./server-seo');

const app = express();
const PORT = process.env.PORT || 3001;
const BUILD_DIR = path.join(__dirname, 'build');

app.disable('x-powered-by');

// Security headers applied to every response (HTML, assets, redirects, API-ish
// JSON, and errors). The CSP is tuned for the CRA SPA: MUI/emotion injects
// inline styles, the Three.js hero needs blob: workers/images, and the clinic
// portal calls the Cloudflare-fronted API at api.autobebesys.com. script-src
// stays 'self'; the only inline script in index.html is a non-executable
// application/ld+json data block.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://api.autobebesys.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join('; ');

app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  next();
});

// Origin protection: Cloudflare adds X-Origin-Secret for the public hostnames,
// so direct requests to the *.fly.dev origin (which bypass Cloudflare) are
// rejected. Unset in local dev, where the check is skipped.
function secretMatches(provided, expected) {
  const a = crypto.createHash('sha256').update(String(provided || '')).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

app.use((req, res, next) => {
  const expected = process.env.ORIGIN_SECRET;
  if (!expected) return next();
  if (req.path === '/healthz') return next();
  if (secretMatches(req.get('x-origin-secret'), expected)) return next();
  return res.status(403).json({ error: 'Forbidden' });
});

app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Source maps are not built or deployed; never fall through to the SPA
// catch-all and hand out index.html for a .map URL.
app.use((req, res, next) => {
  if (req.path.toLowerCase().endsWith('.map')) {
    return res.status(404).type('text').send('Not Found');
  }
  return next();
});

app.use(compression());
app.use('/api/project-chat', require('./project-chat').projectChat());
app.use(cors());
app.use(express.json());

function incomingQuery(originalUrl) {
  const index = originalUrl.indexOf('?');
  return index === -1 ? '' : originalUrl.slice(index + 1);
}

function appendQuery(target, query) {
  if (!query) return target;
  return target + (target.includes('?') ? '&' : '?') + query;
}

// Send crawlers and browsers to one canonical URL before serving any files.
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const normalized = normalizePathname(req.path);
  if (normalized !== req.path) {
    return res.redirect(301, normalized + req.originalUrl.slice(req.path.length));
  }
  const target = getRedirect(req.path);
  if (target) return res.redirect(301, appendQuery(target, incomingQuery(req.originalUrl)));
  return next();
});

app.use(express.static(BUILD_DIR, { index: false, redirect: false }));

// Send the SPA with the correct status, crawl directives and per-page head.
app.get('*', (req, res, next) => {
  try {
    const seo = getSeo(req.path);
    const html = injectSeo(fs.readFileSync(path.join(BUILD_DIR, 'index.html'), 'utf8'), req.path);
    res.status(seo.statusCode);
    if (!seo.indexable) res.set('X-Robots-Tag', 'noindex, nofollow');
    res.set('Cache-Control', 'no-cache');
    res.type('html').send(html);
  } catch (error) {
    next(error);
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Visit http://localhost:${PORT} to view the application`);
  });
}

module.exports = app;
