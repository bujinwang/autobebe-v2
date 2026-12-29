import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'react-feather';

type CaseLink = { label: string; href: string };

const aiCaseStudies = [
  {
    number: '01',
    kind: 'AI workflow',
    sector: 'Health insurance',
    title: 'Four minutes saved per claim',
    paragraphs: [
      'Claims staff used to read each document and enter the details by hand. I built a workflow that reads the document, extracts the key fields and prepares the claim for review.',
      'Staff still check the result. An audit trail records each step, so a reviewer can trace a decision back to the original claim. Processing time fell from five minutes to one minute per claim.',
    ],
    facts: [
      ['Focus', 'Document AI for claims'],
      ['How', 'Field extraction with human review and an audit trail'],
      ['Result', '5 min → 1 min per claim'],
    ],
  },
  {
    number: '02',
    kind: 'AI product',
    sector: 'Digital health',
    title: 'An AI intake app that keeps each clinic’s patients inside its clinic',
    paragraphs: [
      'JoyTriage helps clinics collect patient intake and prepare AI symptom summaries for clinical review; it is live on the App Store. I built the product and, in December 2026, ran the same external review I run for clients against its site and API.',
      'The review produced 12 findings: missing security headers, a way around the edge, account enumeration on password reset, weak email authentication, public API docs and source maps. Each was fixed and confirmed by a re-scan. A second code review then found two cross-clinic access gaps, where one clinic’s staff could reach another clinic’s patients and appointments. The patient and appointment routes were narrowed to the caller’s clinic, and the change was verified in production: 12 automated tests pass and 25 live checks returned 0 failures.',
      'The clean-up also closed the credential path: default seed passwords were removed from the code, the nine affected accounts were rotated, and the seed script now refuses to run in production or outside localhost. Patient details never go to the general AI chat — the site’s own notice lists what is sent to the model, how much, and where it may be processed.',
    ],
    facts: [
      ['Focus', 'AI patient intake and symptom summaries'],
      ['How', 'Product build, external review, static code review, live verification'],
      ['Result', '12 findings fixed; 25 live checks, 0 failures'],
    ],
    links: [
      { label: 'Source: github.com/bujinwang/autobebe-v2', href: 'https://github.com/bujinwang/autobebe-v2' },
      { label: 'JoyTriage on the App Store', href: 'https://apps.apple.com/ca/app/joytriage/id6743717260' },
    ] as CaseLink[],
  },
  {
    number: '03',
    kind: 'AI agents',
    sector: 'Restaurants',
    title: 'An AI assistant that can’t move money on its own',
    paragraphs: [
      'BossAI (掌柜 AI) is a bilingual, voice-first operations platform for independent restaurants and bubble-tea shops in Alberta. Owners ask a question in English or Chinese; the assistant reads live revenue, stock, shift and payroll data through server-side tools scoped to their organisation and permitted stores.',
      'Anything that touches money, schedules or staff is proposed first and written to an approval table with a 30-minute expiry. It runs only after an explicit confirmation, and the execution is transactional and audit-logged. Per-user quotas and route rate limits cap use; when the model key is missing, the API returns 503 rather than a made-up answer.',
    ],
    facts: [
      ['Focus', 'Multi-tenant AI operations for independent restaurants'],
      ['How', 'Server-side tool use, tenant-scoped authorization, approval ledger'],
      ['Result', 'AI proposes; the owner confirms; every action is logged'],
    ],
    links: [
      { label: 'Source: github.com/bujinwang/boss-ai', href: 'https://github.com/bujinwang/boss-ai' },
    ] as CaseLink[],
  },
  {
    number: '04',
    kind: 'AI product',
    sector: 'Legal evidence',
    title: 'Searchable testimony, with the chain of custody intact',
    paragraphs: [
      'A proof of concept that turns audio evidence — interviews, body-camera audio, cassette transfers — into a searchable, timestamped transcript corpus. An investigator types a phrase and gets ranked passages; the original recording jumps to the right second.',
      'A reviewer corrects the transcript and verifies it. The AI’s text, every revision and every action are preserved, alongside custody events for each exhibit. The AI components are swappable, and when one is unavailable it degrades with an explicit reason instead of failing the pipeline. 113 tests cover the acceptance criteria.',
    ],
    facts: [
      ['Focus', 'AI-assisted audio evidence review'],
      ['How', 'Speech recognition, hybrid search, revision history and custody records'],
      ['Result', '113 passing tests; every change attributed'],
    ],
    links: [
      { label: 'Source: github.com/bujinwang/audio-evidence-poc', href: 'https://github.com/bujinwang/audio-evidence-poc' },
    ] as CaseLink[],
  },
  {
    number: '05',
    kind: 'AI product',
    sector: 'Retail',
    title: 'A vision pipeline that won’t invent its numbers',
    paragraphs: [
      'SnapList turns one garment photo into a marketplace-ready listing pack: a cleaned-up image, suggested attributes, optional virtual try-on, and exports for eBay, Poshmark and Vinted.',
      'The pipeline runs local-first and its evaluation harness enforces an honesty rule: every metric is labelled MEASURED, ASSUMPTION or UNMEASURED, and the telemetry gate prints “GATE NOT EVALUATED — n=0. This is NOT a pass.” on an empty database. That keeps a demo answer from becoming a claim.',
    ],
    facts: [
      ['Focus', 'Photo-to-listing vision pipeline'],
      ['How', 'Local-first inference, evaluation harness, telemetry gate'],
      ['Result', 'Claims tied to measured evidence'],
    ],
    links: [
      { label: 'Source: github.com/bujinwang/snaplist', href: 'https://github.com/bujinwang/snaplist' },
    ] as CaseLink[],
  },
];

const securityReviews = [
  {
    number: '06',
    kind: 'Access-control review',
    sector: 'Workforce services',
    title: 'The network gate was in the browser. The API took any token.',
    paragraphs: [
      'A workforce-services platform gave its digitised-records modules two guards: they were meant to open only from the company network, and only to users assigned to them. Both guards lived in the browser — a network check compared the visitor’s public IP against a prefix list shipped in the JavaScript, and module assignment only filtered the sidebar. The API behind them checked neither: it forwarded requests without checking assignment or origin, and the module service accepted any structurally valid token without verifying its signature.',
      'A forged, unsigned token — from a home connection, with no account — returned the customer list on the test instance. On the production host the same token returned real customer records, locations and order data; with an admin claim, the core API returned the user table — 215 accounts, each with a password-reset key. Every request was a read-only GET and nothing was changed. It was reported privately to the engineering team with the fix path: verify tokens against the identity provider’s keys, enforce module assignment and network policy on the server, and treat the browser check as a hint.',
      'A week later an external review of the production host found the same trust gap reachable from the open internet: the Django backend was answering on two extra application ports, one without TLS, with DEBUG on — exposing middleware source, the URL map, settings and database coordinates. That review closed with 11 findings: 1 Critical, 1 High, 4 Medium, 3 Low, 2 Info.',
    ],
    facts: [
      ['Focus', 'Access control and token trust'],
      ['How', 'Code review, read-only forged-token reproduction, external verification'],
      ['Result', 'Critical bypass confirmed in production; reported privately'],
    ],
  },
  {
    number: '07',
    kind: 'External review',
    sector: 'Utility',
    title: 'The main site was well defended. A subsidiary site carried the risk.',
    paragraphs: [
      'A utility asked for an OWASP Top 10 review of its public web estate. The main site sat behind a WAF, HSTS preload, modern TLS and IP-restricted origins — and it held up. The findings concentrated on a subsidiary WordPress site and on error handling.',
      'The subsidiary ran a contact-form plugin version exposed to a critical (CVSS 9.8) file-upload vulnerability, though the forms in use did not expose the known upload path; a CMS error page disclosed an internal host name and physical path; clickjacking protection and a stricter content policy were missing. Fourteen findings in total — 1 High, 4 Medium, 8 Low, 1 Info — each with a fix and a way to check it. No request changed data.',
    ],
    facts: [
      ['Focus', 'External OWASP Top 10 assessment'],
      ['How', 'Passive reconnaissance, low-volume requests, manual verification'],
      ['Result', '14 findings ranked; nothing modified'],
    ],
  },
  {
    number: '08',
    kind: 'External review',
    sector: 'Accounting',
    title: 'The portal held. The email domain was the way in.',
    paragraphs: [
      'An accounting firm’s client portal runs on a multi-tenant SaaS platform behind Cloudflare. The portal itself was sound: modern TLS, HSTS, managed challenges, no exposed files or verbose errors.',
      'The weakness was around it. The firm’s domain had DMARC in monitoring mode (p=none) and a soft-fail SPF (~all), so an invoice or “your document is ready” email could pass many inboxes. That single DNS finding was the review’s only Medium. A first automated pass had been tainted by the bot challenge — the 403s were challenge pages, not findings — so the real picture came from a browser session and a clean HTTP re-test.',
    ],
    facts: [
      ['Focus', 'Client portal and email-spoofing exposure'],
      ['How', 'Low-intrusion external review with browser validation'],
      ['Result', 'Portal clear; DNS fix path delivered'],
    ],
  },
  {
    number: '09',
    kind: 'External review',
    sector: 'Retail',
    title: 'Zero web vulnerabilities — and a 2014 repository',
    paragraphs: [
      'A retailer asked for a black-box review of its Shopify storefront. An AI pentest flow ran to completion (9/9 subtasks) and confirmed the platform and theme controls; it found no exploitable web vulnerability. A manual OSINT pass found what the tool had missed: source code from the company’s old 2014 ASP.NET site was still public in a third-party GitHub test account.',
      'There were no passwords in it and the old server was gone, but internal scheduling and commission logic was exposed. It was reported as the single Low finding with a takedown recommendation. Six of the items the tool listed as “informational” were actually checks that had passed — reclassified so the owner could read the report straight.',
    ],
    facts: [
      ['Focus', 'Shopify storefront black-box review'],
      ['How', 'AI agent flow plus manual OSINT'],
      ['Result', '0 web vulnerabilities; 1 Low source-code leak'],
    ],
  },
  {
    number: '10',
    kind: 'External review',
    sector: 'Non-profit',
    title: 'The website was fine. The SSH server was six years unsupported.',
    paragraphs: [
      'A non-profit’s Squarespace site had no exposed files and no cross-site scripting; the gaps were a few missing headers and a weak HSTS policy. The authorised check also covered the organisation’s own network.',
      'There, RDP was open to the internet, and a public SSH server ran Ubuntu 19.04 — end-of-life since January 2020 and still accepting password authentication. Overall risk was Medium–Low for the website and High for the network. The report changed the priority order: close and upgrade the remote-access services first; the headers second.',
    ],
    facts: [
      ['Focus', 'Website and public attack surface'],
      ['How', 'Passive and rate-limited active reconnaissance'],
      ['Result', '1 High (end-of-life SSH) and 1 Medium (public RDP) prioritised'],
    ],
  },
];

const methodCards = [
  {
    title: 'Automation is a first pass.',
    text: 'A bot wall can fool a scanner into reporting 403s that are just challenge pages, and a scanner will not find a legacy repository under someone else’s account. Every finding is re-tested by hand.',
  },
  {
    title: 'Proof stays read-only.',
    text: 'Use the smallest request that shows the issue. No data is changed, no passwords guessed, no accounts created.',
  },
  {
    title: 'Say how each finding was made.',
    text: 'Live request, source-code review, or inference — labelled. Checks that passed are listed as passed.',
  },
  {
    title: 'Report privately, with a fix path.',
    text: 'The owner gets the reproduction, the cause, a proposed fix and a way to check it. Details that could let someone repeat a finding stay private.',
  },
];

function WorkCard({ item, links }: {
  item: {
    number: string;
    kind: string;
    sector: string;
    title: string;
    paragraphs: string[];
    facts: string[][];
  };
  links?: CaseLink[];
}) {
  return (
    <article>
      <div className="ab-work-meta">
        <span>{item.number}</span>
        <span>{item.kind}</span>
        <span>{item.sector}</span>
      </div>
      <h2>{item.title}</h2>
      {item.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      <dl className="ab-facts">
        {item.facts.map(([term, detail]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      {links && (
        <div className="ab-links">
          {links.map(link => (
            <a key={link.href} className="ab-link" href={link.href} target="_blank" rel="noreferrer">
              {link.label} <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </article>
  );
}

export default function CaseStudies() {
  return (
    <>
      <article className="ab-wrap ab-section ab-guide ab-guide-flush">
        <div className="ab-label">Case studies</div>
        <h1>AI and security, in practice</h1>
        <p className="ab-lede">AI projects I have built, and security reviews I have run for other organisations. Where a client is involved, names and details that could identify the system are withheld.</p>
        <p>Before Autobebe Systems I designed identity and access controls for a platform serving more than 500,000 members and led engineering for a legal billing platform. That background shapes how every project here is scoped and tested.</p>
        <Link className="ab-link" to="/about">Meet Bert Wang <ArrowRight size={18} aria-hidden="true" /></Link>

        <div className="ab-label" style={{ marginTop: '3rem' }}>AI products &amp; platforms</div>
        <h2>AI that ships with its guardrails on.</h2>
        <p>Five projects where the AI feature and the controls around it were built together: who can see the data, what the model may do on its own, and how the result is checked.</p>
        <div className="ab-list ab-work">
          {aiCaseStudies.map(item => <WorkCard key={item.number} item={item} links={item.links} />)}
        </div>
      </article>

      <section className="ab-soft" aria-labelledby="case-studies-security-title">
        <div className="ab-wrap ab-section">
          <div className="ab-label">Security reviews, in the field</div>
          <h2 id="case-studies-security-title">The tool is a first draft. The reviewer signs the findings.</h2>
          <p className="ab-method-intro">Recent security reviews for Canadian organisations, published anonymously. Each begins with what was observable and ends with a prioritised fix path. Names and details that could identify the system are withheld.</p>
          <div className="ab-list ab-work">
            {securityReviews.map(item => <WorkCard key={item.number} item={item} />)}
          </div>
          <div className="ab-links">
            <Link className="ab-link" to="/security">See the software-company reviews on the security page <ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      <section className="ab-incident" aria-labelledby="case-studies-method-title">
        <div className="ab-wrap ab-section">
          <div className="ab-label">Method</div>
          <h2 id="case-studies-method-title">What the report will and will not say.</h2>
          <p className="ab-method-intro">The same rules apply to product reviews and to client engagements.</p>
          <div className="ab-services">
            {methodCards.map(card => (
              <article key={card.title}>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ab-cta" aria-labelledby="case-studies-cta-title">
        <div className="ab-wrap">
          <div>
            <h2 id="case-studies-cta-title">Have an AI idea — or a system that needs a second look?</h2>
            <p>Bring a workflow, a product or a question about access. I’ll set out what was reviewed and what the conclusion is based on.</p>
            <p>Prefer to talk? Call or text <a className="ab-phone-link" href="tel:+17802785588">780-278-5588</a>, or email <a className="ab-email" href="mailto:bert@autobebesys.com">bert@autobebesys.com</a>.</p>
          </div>
          <Link className="ab-btn" to="/contact">Discuss your project <ArrowUpRight size={20} aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  );
}
