'use strict';

const siteMeta = require('./src/seo/siteMeta.json');

const ORIGIN = siteMeta.siteUrl.replace(/\/$/, '');
const PRIVATE_SECTION = /^\/(?:dashboard|appointments|staff|profile|settings)(?:\/|$)/;
const INDEX_ROBOTS = 'index, follow, max-image-preview:large';
const NOINDEX_ROBOTS = 'noindex, nofollow';
const SEO_PLACEHOLDER = /<meta[^>]*name=["']seo-placeholder["'][^>]*>/i;

function normalizePathname(pathname) {
  const pathOnly = (pathname || '/').split(/[?#]/)[0] || '/';
  const leading = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  const collapsed = leading.replace(/\/{2,}/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : '/';
}

function getRedirect(pathname) {
  const path = normalizePathname(pathname);
  return Object.prototype.hasOwnProperty.call(siteMeta.redirects, path)
    ? siteMeta.redirects[path]
    : null;
}

function getSeo(pathname) {
  const path = normalizePathname(pathname);
  const page = siteMeta.pages[path];
  const shared = {
    imageUrl: `${ORIGIN}${siteMeta.defaultImage.path}`,
    imageAlt: siteMeta.defaultImage.alt,
    imageWidth: siteMeta.defaultImage.width,
    imageHeight: siteMeta.defaultImage.height,
  };

  if (page) {
    return {
      ...shared,
      statusCode: 200,
      title: page.title,
      description: page.description,
      indexable: true,
      canonical: `${ORIGIN}${path === '/' ? '/' : path}`,
      shareTitle: page.shareTitle || page.title,
      shareDescription: page.shareDescription || page.description,
      schemaType: page.schemaType || 'WebPage',
    };
  }

  const privateTitle = siteMeta.privatePages[path];
  if (privateTitle || PRIVATE_SECTION.test(path)) {
    const title = privateTitle || 'Clinic portal | Autobebe Systems';
    return {
      ...shared,
      statusCode: 200,
      title,
      description: 'Sign in to the Autobebe clinic portal.',
      indexable: false,
      canonical: null,
      shareTitle: title,
      shareDescription: 'Sign in to the Autobebe clinic portal.',
      schemaType: 'WebPage',
    };
  }

  return {
    ...shared,
    statusCode: 404,
    title: siteMeta.notFound.title,
    description: siteMeta.notFound.description,
    indexable: false,
    canonical: null,
    shareTitle: siteMeta.notFound.title,
    shareDescription: siteMeta.notFound.description,
    schemaType: 'WebPage',
  };
}

function buildPageSchema(pathname, seo = getSeo(pathname)) {
  if (!seo.indexable || !seo.canonical) return null;
  return {
    '@context': 'https://schema.org',
    '@type': seo.schemaType,
    '@id': `${seo.canonical}#webpage`,
    url: seo.canonical,
    name: seo.title,
    description: seo.description,
    inLanguage: siteMeta.language,
    isPartOf: { '@id': `${ORIGIN}/#website` },
    about: { '@id': `${ORIGIN}/#organization` },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: seo.imageUrl,
      width: seo.imageWidth,
      height: seo.imageHeight,
      caption: seo.imageAlt,
    },
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeJsonLd(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function renderHead(pathname) {
  const seo = getSeo(pathname);
  const robots = seo.indexable ? INDEX_ROBOTS : NOINDEX_ROBOTS;
  const tags = [
    `<title>${escapeHtml(seo.title)}</title>`,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
  ];

  if (seo.canonical) {
    tags.push(`<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`);
  }

  tags.push(`<meta property="og:site_name" content="${escapeHtml(siteMeta.siteName)}" />`);
  tags.push(`<meta property="og:locale" content="${escapeHtml(siteMeta.locale)}" />`);
  tags.push('<meta property="og:type" content="website" />');
  tags.push(`<meta property="og:title" content="${escapeHtml(seo.shareTitle)}" />`);
  tags.push(`<meta property="og:description" content="${escapeHtml(seo.shareDescription)}" />`);
  if (seo.canonical) {
    tags.push(`<meta property="og:url" content="${escapeHtml(seo.canonical)}" />`);
  }
  tags.push(`<meta property="og:image" content="${escapeHtml(seo.imageUrl)}" />`);
  tags.push(`<meta property="og:image:width" content="${seo.imageWidth}" />`);
  tags.push(`<meta property="og:image:height" content="${seo.imageHeight}" />`);
  tags.push(`<meta property="og:image:alt" content="${escapeHtml(seo.imageAlt)}" />`);

  tags.push('<meta name="twitter:card" content="summary_large_image" />');
  tags.push(`<meta name="twitter:title" content="${escapeHtml(seo.shareTitle)}" />`);
  tags.push(`<meta name="twitter:description" content="${escapeHtml(seo.shareDescription)}" />`);
  tags.push(`<meta name="twitter:image" content="${escapeHtml(seo.imageUrl)}" />`);
  tags.push(`<meta name="twitter:image:alt" content="${escapeHtml(seo.imageAlt)}" />`);

  const pageSchema = buildPageSchema(pathname, seo);
  if (pageSchema) {
    tags.push(`<script type="application/ld+json" id="page-schema">${safeJsonLd(pageSchema)}</script>`);
  }

  return tags.join('\n    ');
}

function injectSeo(html, pathname) {
  if (!SEO_PLACEHOLDER.test(html)) {
    throw new Error('SEO placeholder not found in index.html');
  }
  return html.replace(SEO_PLACEHOLDER, () => renderHead(pathname));
}

module.exports = {
  normalizePathname,
  getRedirect,
  getSeo,
  renderHead,
  buildPageSchema,
  injectSeo,
  INDEX_ROBOTS,
  NOINDEX_ROBOTS,
};
