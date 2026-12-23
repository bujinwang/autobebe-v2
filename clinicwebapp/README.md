# Autobebe Systems website and clinic portal

The public website and the clinic portal share this React application. Run the commands below from `clinicwebapp/` in the `bujinwang/autobebe-v2` repository.

## Public pages

| Route | Purpose |
| --- | --- |
| `/` | AI consulting services, claims case study and security approach |
| `/about` and `/blog` | Founder experience and a first-pilot guide |
| `/security` | Anonymised security reviews, incident-recovery evidence and working method |
| `/contact` and `/demo` | Enquiries and product demo requests |
| `/platforms` | JoyTriage and AIBeautyLens downloads |
| `/login` | Clinic staff sign-in |
| `/privacy` | Existing privacy policy |

The marketing components are in `src/pages/autobebesys/`, with the common navigation in `src/components/PublicLayout.tsx` and styles in `src/styles/consulting.css`. The clinic portal retains its own authenticated routes. Enquiries go through the existing backend endpoint `POST /api/support/message` to the support mailbox. The direct email link goes to Bert.

The homepage hero is progressively enhanced by `src/pages/autobebesys/HeroScene.tsx`, a lazy-loaded Three.js layer sampled from `public/images/rockies.webp`. The original image remains in the markup as the fallback for no WebGL and `prefers-reduced-motion: reduce`; the scene also pauses offscreen or in a hidden tab.

## Local development

```sh
npm ci --legacy-peer-deps
npm start
```

The development server uses port 3001 by default. Set `REACT_APP_API_URL` in an untracked `.env.local` for a local API. React embeds those variables in the frontend bundle. Keep secrets out of them.

## Checks

```sh
npm test -- --watchAll=false --runInBand
npm run test:server
npx tsc --noEmit
npm run build
PORT=8080 npm run serve
```

Open [the local build](http://localhost:8080). Test the navigation, product links, demo topic, the clinic sign-in page and a direct visit to a protected route while signed out. The automated tests mock the enquiry service. Submitting a form against the production API sends real email.

## Search metadata and indexing

Page titles, descriptions and social preview copy live in `src/seo/siteMeta.json`; `src/seo/seo.ts` applies them during client-side navigation. In production `server-seo.js` injects the title, description, canonical URL, robots directive, Open Graph/Twitter tags and JSON-LD into the HTML for each route before it is sent. It also gives unknown routes a real 404 and redirects legacy URLs. Keep the `seo-placeholder` meta tag in `public/index.html`; the server replaces it.

Public pages are indexable. Clinic portal paths are noindex and are not listed in `public/sitemap.xml`. When adding a public route, update `siteMeta.json`, `sitemap.xml` and the client route definitions together, then rebuild and check:

```sh
curl -s https://www.autobebesys.com/security | sed -n '1,35p'
curl -sI https://www.autobebesys.com/this-page-does-not-exist
curl -s https://www.autobebesys.com/sitemap.xml
```

The apex hostname also needs a Fly-issued certificate before it can serve the site. A Cloudflare 525 is an origin TLS problem, not an application route problem.

## Hosting and release

GoDaddy is the registrar. Cloudflare handles DNS for `autobebesys.com`. The [www site](https://www.autobebesys.com/) runs on Fly.io as `autobebesys`. The Express container listens on port 8080, matching `fly.toml`. The backend and database are separate services.

A GitHub push alone does not run a deployment workflow in this repository. For an approved release, check the account, app and current release first. Run these commands from this directory with an authenticated Fly CLI.

```sh
fly auth whoami
fly status --app autobebesys
fly releases --app autobebesys
fly config validate
fly deploy --app autobebesys
```

Check [the homepage](https://www.autobebesys.com/), [clinic sign-in](https://www.autobebesys.com/login), [apps](https://www.autobebesys.com/platforms) and [security work](https://www.autobebesys.com/security). Check the apex domain independently. A Cloudflare 525 response requires investigating the origin TLS connection and certificate before changing application routes. Keep the existing mail records and TLS verification settings in place.
