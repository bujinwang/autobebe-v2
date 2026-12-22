const express = require('express');
const path = require('path');
const fs = require('fs');
const compression = require('compression');
const cors = require('cors');
const { getRedirect, getSeo, injectSeo, normalizePathname } = require('./server-seo');

const app = express();
const PORT = process.env.PORT || 3001;
const BUILD_DIR = path.join(__dirname, 'build');

app.disable('x-powered-by');
app.use(compression());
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
