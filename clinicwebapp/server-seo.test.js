'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const siteMeta = require('./src/seo/siteMeta.json');
const { getRedirect, getSeo, injectSeo, renderHead, buildPageSchema } = require('./server-seo');

const pageHtml = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');

test('every public page gets a unique canonical URL, robots meta and parseable page schema', () => {
  const publicPaths = Object.keys(siteMeta.pages);
  const canonicals = publicPaths.map((urlPath) => getSeo(urlPath).canonical);
  assert.equal(new Set(canonicals).size, publicPaths.length);

  for (const urlPath of publicPaths) {
    const seo = getSeo(urlPath);
    assert.equal(seo.statusCode, 200);
    assert.equal(seo.indexable, true);
    assert.equal(seo.canonical, `https://www.autobebesys.com${urlPath === '/' ? '/' : urlPath}`);

    const head = renderHead(urlPath);
    assert.match(head, /<title>/);
    assert.match(head, /<meta name="description"/);
    assert.match(head, /<meta name="robots" content="index, follow, max-image-preview:large" \/>/);
    assert.match(head, /<link rel="canonical"/);
    assert.match(head, /property="og:title"/);
    assert.match(head, /name="twitter:card" content="summary_large_image"/);

    const schemaMatch = head.match(/<script type="application\/ld\+json" id="page-schema">(.*?)<\/script>/s);
    assert.ok(schemaMatch);
    assert.doesNotThrow(() => JSON.parse(schemaMatch[1]));
    assert.equal(buildPageSchema(urlPath).url, seo.canonical);
  }
});

test('private portal routes and 404s are noindex and omit canonical and page schema', () => {
  for (const urlPath of ['/login', '/forgot-password', '/reset-password', '/dashboard', '/appointments/abc', '/staff/new', '/profile', '/settings']) {
    const seo = getSeo(urlPath);
    assert.equal(seo.statusCode, 200);
    assert.equal(seo.indexable, false);
    const head = renderHead(urlPath);
    assert.match(head, /name="robots" content="noindex, nofollow"/);
    assert.doesNotMatch(head, /rel="canonical"/);
    assert.doesNotMatch(head, /id="page-schema"/);
  }

  const missing = getSeo('/not-a-real-page');
  assert.equal(missing.statusCode, 404);
  assert.equal(missing.indexable, false);
  assert.match(renderHead('/not-a-real-page'), /name="robots" content="noindex, nofollow"/);
});

test('legacy and alternate URLs redirect to one canonical path', () => {
  assert.equal(getRedirect('/demo'), '/contact?topic=demo');
  assert.equal(getRedirect('/joytriage'), '/platforms');
  assert.equal(getRedirect('/aibeautylens'), '/platforms');
  assert.equal(getRedirect('/joytriage/signup'), '/platforms');
  assert.equal(getRedirect('/aibeautylens/signup'), '/platforms');
  assert.equal(getRedirect('/index.html'), '/');
  assert.equal(getRedirect('/about'), null);
});

test('injectSeo replaces the placeholder exactly once and emits the right page head', () => {
  const html = injectSeo(pageHtml, '/security');
  assert.ok(!html.includes('seo-placeholder'));
  assert.ok(html.includes('<title>Security work, in brief | Autobebe Systems</title>'));
  assert.ok(html.includes('<link rel="canonical" href="https://www.autobebesys.com/security" />'));
  assert.equal((html.match(/name="description"/g) || []).length, 1);
  assert.equal((html.match(/id="page-schema"/g) || []).length, 1);
  assert.throws(() => injectSeo('<html><head></head></html>', '/'), /placeholder/);
});

test('the sitemap lists exactly the canonical public URLs', () => {
  const sitemap = fs.readFileSync(path.join(__dirname, 'public', 'sitemap.xml'), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]).sort();
  const canonicals = Object.keys(siteMeta.pages).map((urlPath) => getSeo(urlPath).canonical).sort();
  assert.deepEqual(locations, canonicals);
  assert.match(fs.readFileSync(path.join(__dirname, 'public', 'robots.txt'), 'utf8'), /Sitemap: https:\/\/www\.autobebesys\.com\/sitemap\.xml/);
});
