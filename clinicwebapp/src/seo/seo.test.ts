import { applySeo, buildPageSchema, normalizePathname, resolveSeo, siteMeta } from './seo';

const expectedPaths = ['/', '/about', '/blog', '/careers', '/case-studies', '/contact', '/platforms', '/privacy', '/security', '/security/pen-testing'];

test('normalizes paths and strips query strings and trailing slashes', () => {
  expect(normalizePathname('/about/?utm_source=test#team')).toBe('/about');
  expect(normalizePathname('//security//')).toBe('/security');
  expect(normalizePathname('')).toBe('/');
});

test('every public page has unique metadata, a canonical URL and page schema', () => {
  expect(Object.keys(siteMeta.pages).sort()).toEqual(expectedPaths);
  const titles = expectedPaths.map((path) => resolveSeo(path).title);
  const descriptions = expectedPaths.map((path) => resolveSeo(path).description);
  expect(new Set(titles).size).toBe(expectedPaths.length);
  expect(new Set(descriptions).size).toBe(expectedPaths.length);

  expectedPaths.forEach((path) => {
    const seo = resolveSeo(path);
    expect(seo.indexable).toBe(true);
    expect(seo.canonical).toBe(`https://www.autobebesys.com${path === '/' ? '/' : path}`);
    expect(seo.title).toContain('Autobebe Systems');
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.description.length).toBeGreaterThanOrEqual(100);
    expect(seo.description.length).toBeLessThanOrEqual(160);
    expect(seo.imageUrl).toBe('https://www.autobebesys.com/images/rockies.webp');
    expect(buildPageSchema(path)?.['@context']).toBe('https://schema.org');
  });

  expect(buildPageSchema('/security')?.['@type']).toBe('CollectionPage');
  expect(buildPageSchema('/case-studies')?.['@type']).toBe('CollectionPage');
  expect(buildPageSchema('/contact')?.['@type']).toBe('ContactPage');
});

test('private portal pages and unknown URLs are noindex without a canonical', () => {
  for (const path of ['/login', '/forgot-password', '/reset-password', '/dashboard', '/appointments/abc', '/staff/new', '/profile', '/settings']) {
    const seo = resolveSeo(path);
    expect(seo.indexable).toBe(false);
    expect(seo.canonical).toBeNull();
    expect(buildPageSchema(path)).toBeNull();
  }

  const missing = resolveSeo('/does-not-exist');
  expect(missing.indexable).toBe(false);
  expect(missing.title).toBe('Page not found | Autobebe Systems');
});

test('applySeo updates the document head and replaces the page schema without duplicates', () => {
  applySeo('/security');
  applySeo('/security');

  expect(document.title).toBe('Security work, in brief | Autobebe Systems');
  expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toContain('Anonymised notes');
  expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('index, follow, max-image-preview:large');
  expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://www.autobebesys.com/security');
  expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe('Security work, in brief | Autobebe Systems');
  expect(document.head.querySelector('meta[name="twitter:card"]')?.getAttribute('content')).toBe('summary_large_image');
  expect(document.head.querySelectorAll('#page-schema')).toHaveLength(1);
  expect(JSON.parse(document.getElementById('page-schema')?.textContent || '{}')['@type']).toBe('CollectionPage');

  applySeo('/login');
  expect(document.title).toBe('Clinic sign-in | Autobebe Systems');
  expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow');
  expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
  expect(document.getElementById('page-schema')).toBeNull();
});
