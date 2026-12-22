import siteMetaData from './siteMeta.json';

type PageMeta = {
  title: string;
  description: string;
  shareTitle?: string;
  shareDescription?: string;
  schemaType?: string;
};

type SiteMeta = {
  siteUrl: string;
  siteName: string;
  locale: string;
  language: string;
  defaultImage: { path: string; width: number; height: number; alt: string };
  pages: Record<string, PageMeta>;
  privatePages: Record<string, string>;
  notFound: { title: string; description: string };
  redirects: Record<string, string>;
};

export const siteMeta = siteMetaData as unknown as SiteMeta;
const ORIGIN = siteMeta.siteUrl.replace(/\/$/, '');
const PRIVATE_SECTION = /^\/(?:dashboard|appointments|staff|profile|settings)(?:\/|$)/;

export interface ResolvedSeo {
  title: string;
  description: string;
  indexable: boolean;
  canonical: string | null;
  shareTitle: string;
  shareDescription: string;
  imageUrl: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  schemaType: string;
}

export function normalizePathname(pathname: string): string {
  const pathOnly = (pathname || '/').split(/[?#]/)[0] || '/';
  const leading = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  const collapsed = leading.replace(/\/{2,}/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : '/';
}

function imageUrl(): string {
  const imagePath = siteMeta.defaultImage.path.startsWith('/')
    ? siteMeta.defaultImage.path
    : `/${siteMeta.defaultImage.path}`;
  return `${ORIGIN}${imagePath}`;
}

export function resolveSeo(pathname: string): ResolvedSeo {
  const path = normalizePathname(pathname);
  const page = siteMeta.pages[path];
  const shared = {
    imageUrl: imageUrl(),
    imageAlt: siteMeta.defaultImage.alt,
    imageWidth: siteMeta.defaultImage.width,
    imageHeight: siteMeta.defaultImage.height,
  };

  if (page) {
    const canonical = `${ORIGIN}${path === '/' ? '/' : path}`;
    return {
      ...shared,
      title: page.title,
      description: page.description,
      indexable: true,
      canonical,
      shareTitle: page.shareTitle || page.title,
      shareDescription: page.shareDescription || page.description,
      schemaType: page.schemaType || 'WebPage',
    };
  }

  const privateTitle = siteMeta.privatePages[path];
  if (privateTitle || PRIVATE_SECTION.test(path)) {
    const title = privateTitle || 'Clinic portal | Autobebe Systems';
    const description = 'Sign in to the Autobebe clinic portal.';
    return {
      ...shared,
      title,
      description,
      indexable: false,
      canonical: null,
      shareTitle: title,
      shareDescription: description,
      schemaType: 'WebPage',
    };
  }

  return {
    ...shared,
    title: siteMeta.notFound.title,
    description: siteMeta.notFound.description,
    indexable: false,
    canonical: null,
    shareTitle: siteMeta.notFound.title,
    shareDescription: siteMeta.notFound.description,
    schemaType: 'WebPage',
  };
}

export function buildPageSchema(
  pathname: string,
  seo: ResolvedSeo = resolveSeo(pathname),
): Record<string, unknown> | null {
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

function setMeta(attribute: 'name' | 'property', key: string, content: string | null) {
  const selector = `meta[${attribute}="${key}"]`;
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (content === null) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function setCanonical(href: string | null) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (href === null) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

export function applySeo(pathname: string): ResolvedSeo {
  const seo = resolveSeo(pathname);
  document.title = seo.title;
  document.documentElement.lang = siteMeta.language;

  setMeta('name', 'description', seo.description);
  setMeta('name', 'robots', seo.indexable
    ? 'index, follow, max-image-preview:large'
    : 'noindex, nofollow');
  setCanonical(seo.canonical);

  setMeta('property', 'og:site_name', siteMeta.siteName);
  setMeta('property', 'og:locale', siteMeta.locale);
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:title', seo.shareTitle);
  setMeta('property', 'og:description', seo.shareDescription);
  setMeta('property', 'og:url', seo.canonical);
  setMeta('property', 'og:image', seo.imageUrl);
  setMeta('property', 'og:image:width', String(seo.imageWidth));
  setMeta('property', 'og:image:height', String(seo.imageHeight));
  setMeta('property', 'og:image:alt', seo.imageAlt);

  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', seo.shareTitle);
  setMeta('name', 'twitter:description', seo.shareDescription);
  setMeta('name', 'twitter:image', seo.imageUrl);
  setMeta('name', 'twitter:image:alt', seo.imageAlt);

  const schema = buildPageSchema(pathname, seo);
  let script = document.getElementById('page-schema') as HTMLScriptElement | null;
  if (!schema) {
    script?.remove();
  } else {
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'page-schema';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
  }

  return seo;
}
