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

The marketing components are in `src/pages/autobebesys/`, with the common navigation in `src/components/PublicLayout.tsx` and styles in `src/styles/consulting.css`. The clinic portal retains its own authenticated routes. Enquiries go through the existing backend endpoint `POST /api/support/message` to Bert’s public business inbox.

The homepage hero is progressively enhanced by `src/pages/autobebesys/HeroScene.tsx`, a lazy-loaded Three.js layer sampled from `public/images/rockies.webp`. The original image remains in the markup as the fallback for no WebGL and `prefers-reduced-motion: reduce`; the scene also pauses offscreen or in a hidden tab.

## Local development

```sh
npm ci
npm start
```

Use Node 24, matching the Docker image. The development server uses port 3001 by default. Set `REACT_APP_API_URL` in an untracked `.env.local` for a local API. React embeds those variables in the frontend bundle. Keep secrets out of them.

## Checks

```sh
npm test -- --runInBand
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

## Public project assistant

The public layout includes a project guide. The clinic sign-in, reset and protected screens do not include it. The guide runs locally with no model key. In production the website Express process also serves the optional DeepSeek chat at `/api/project-chat`, before the static site's CORS middleware.

- Store a dedicated DeepSeek key as the runtime secret `PROJECT_CHAT_DEEPSEEK_KEY` for the Fly app `autobebesys`. Keep it out of Git, build arguments, `REACT_APP_*`, the clinical API and chat transcripts. Removing it restores guide-only mode. No model call is made by the status GET.
- To exercise the integrated app, build with `npm run build` and run `npm run serve` with the key provided through a secret manager. Open `http://localhost:3001` in development. The development server uses esbuild watch mode with the same Express routes. Refresh after editing. Run `npm run test:server` and `CI=true npm test -- --runInBand` for simulated provider and mail checks.
- Visitors opt in to sending one question and up to four recent exchanges to DeepSeek. The server has no chat database or model tools. The shared filters catch some obvious identifiers and secrets, but cannot recognize every kind of sensitive text. Use fictional examples. Keep provider retention and data processing terms under review.
- The server limits each process to 10 model requests per IP per minute, 240 per hour overall, and five concurrent calls. These limits reset on restart and multiply across machines. Use provider billing controls for an account-wide limit.
- Update the public profile in `src/projectChat/knowledge.json`. Keep delivered work in `experience` and hypothetical projects in `pilot`. The profile draws on Bert’s architecture and healthcare résumés, the published case study, About, Security, Apps and pilot guide. Keep client-confidential details, private contacts, rates and résumé files out of it.
- The assistant suggests a handoff for quotes, scheduling, formal decisions and requests for a person. A visitor can always ask directly. The existing support endpoint receives only the visitor-reviewed brief, name, reply email and a fixed subject after explicit submission. A production submission sends real mail. The model cannot send messages or book time.


## Production verification

Build from a clean checkout of this directory. The Docker build installs from the lockfile, tests the web and server code, then compiles a fresh frontend. The build checks for the launcher, the consent screen, the chat endpoint and the Cloudflare API address. Avoid reusing a prebuilt bundle. The runtime image contains the Express dependencies and compiled assets.

After deployment, check that the public homepage opens the consent screen and that clinic sign-in has no launcher. In a fresh AI conversation ask about the insurance claims case study, then ask how many minutes the team saved. Both replies should be labelled DeepSeek. A model failure offers the local guide and an explicit way to resume. Server logs include a failure category without message content.

The separate autobebe-backend service needs MJ_APIKEY_PUBLIC and MJ_APIKEY_PRIVATE as Fly runtime secrets and an authorized Mailjet sender. Never supply them at frontend build time. Delivery testing sends real email. Use an approved test brief and confirm receipt in the inbox. On failure the visitor can copy only their current draft and contact Bert directly.
