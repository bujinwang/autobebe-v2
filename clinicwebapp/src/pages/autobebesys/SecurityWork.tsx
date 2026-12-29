import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'react-feather';

const reviews = [
  {
    number: '01',
    area: 'Access control',
    date: '2026',
    title: 'Does the API enforce the rule the screen shows?',
    paragraphs: [
      'A software company asked whether restrictions its interface presented as access control were actually enforced by the service. I traced the rule from the browser request to the backend decision.',
      'The service accepted requests the interface did not allow. I confirmed the gap with a read-only proof and reported the cause and a proposed fix privately. The details stay private.',
    ],
    facts: [
      ['Focus', 'Access-control enforcement'],
      ['How', 'Source-code review and read-only checks'],
      ['Result', 'Gap confirmed and reported privately'],
    ],
  },
  {
    number: '02',
    area: 'Source-code review',
    date: '2026',
    title: 'Where can a request reach a query?',
    paragraphs: [
      'I reviewed current and legacy codebases for SQL injection. The work followed request input into query construction and separated a path confirmed by source-code review from risks that were only latent.',
      'One confirmed path reached an authorization filter through string-formatted SQL. No request was sent against a live system. The report set out a parameterized fix and a regression check.',
    ],
    facts: [
      ['Scope', 'Current and legacy codebases'],
      ['How', 'Static source-code review; no live requests'],
      ['Result', 'Confirmed path, proposed fix and check'],
    ],
  },
  {
    number: '03',
    area: 'Source-code escrow',
    date: '2026',
    title: 'Could a new team rebuild it from a clean checkout?',
    paragraphs: [
      'An escrow deposit is only useful if another team can take it over and run it without the depositor’s help. I cloned the repository histories and checked the deposit against what a rebuild needs: a release baseline, reproducible dependencies, clean-checkout build evidence and a written ownership record.',
      'The gap was not access to the code. The deposit did not yet provide the evidence a new team would need to rebuild and run it. The report listed the blockers and the evidence the owner should supply next.',
    ],
    facts: [
      ['Scope', 'Active and legacy repositories'],
      ['How', 'History and dependency review'],
      ['Result', 'Blockers to a usable deposit'],
    ],
  },
];

const practice = [
  {
    title: 'Follow the permission to the data',
    text: 'A rule that appears in the interface is not access control until the service holding the data enforces it. Test the API, not the screen.',
  },
  {
    title: 'Keep the proof read-only',
    text: 'Use the smallest request that proves the point. A finding does not become stronger by copying or changing a customer record.',
  },
  {
    title: 'Say how the finding was made',
    text: 'A live request, a source-code review and an inference are labelled separately. Static review is never described as a live test.',
  },
  {
    title: 'Report privately, with a fix path',
    text: 'The report gives the owner the reproduction, the cause, a proposed fix and a way to check it. Details that would let an attacker repeat a finding stay private.',
  },
];

const incidentWork = [
  {
    title: 'Privacy issue',
    text: 'I fixed a privacy issue with a session swap and confirmed the exposure was closed.',
  },
  {
    title: 'Post-attack recovery',
    text: 'I handled the clean-up, rebuilt servers, and restored network and database services.',
  },
  {
    title: 'Ransom letter and DDoS',
    text: 'I worked through a hacker’s ransom letter and a distributed-denial-of-service (DDoS) attack.',
  },
  {
    title: 'Performance tuning',
    text: 'I tuned system performance in production.',
  },
];

export default function SecurityWork() {
  return (
    <>
      <article className="ab-wrap ab-section ab-guide ab-guide-flush">
        <div className="ab-label">Security work</div>
        <h1>Security work, in brief</h1>
        <p className="ab-lede">Three recent security reviews for a Canadian software company, published anonymously. Each sets out the question, what was reviewed and what the work found.</p>
        <p>Client names and details that could identify the system are withheld. These notes describe work I have done; they are not a client endorsement or a security certification.</p>
        <Link className="ab-link" to="/security/pen-testing">Why pen tests matter in the age of AI attacks <ArrowUpRight size={18} aria-hidden="true" /></Link>
        <Link className="ab-link" to="/case-studies">Read AI and security case studies <ArrowUpRight size={18} aria-hidden="true" /></Link>
        <div className="ab-list ab-work">
          {reviews.map(review => (
            <article key={review.number}>
              <div className="ab-work-meta">
                <span>{review.number}</span>
                <span>{review.area}</span>
                <span>{review.date}</span>
              </div>
              <h2>{review.title}</h2>
              {review.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
              <dl className="ab-facts">
                {review.facts.map(([term, detail]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{detail}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      </article>

      <section className="ab-incident" aria-labelledby="security-incident-title">
        <div className="ab-wrap ab-section">
          <div className="ab-label">Incident work</div>
          <h2 id="security-incident-title">When the problem is already live.</h2>
          <p className="ab-method-intro">Security reviews are one part of the work. These are hands-on situations I have handled when a privacy issue, an attack or a performance problem was already affecting a live system.</p>
          <div className="ab-services">
            {incidentWork.map(item => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ab-soft" aria-labelledby="security-method-title">
        <div className="ab-wrap ab-section">
          <div className="ab-label">Method</div>
          <h2 id="security-method-title">Read the rule. Then read the code.</h2>
          <p className="ab-method-intro">The same rules apply to every review: start from the claim the system makes, follow it to the place it is enforced, and record what was observed and what was inferred.</p>
          <div className="ab-services">
            {practice.map(item => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ab-cta" aria-labelledby="security-cta-title">
        <div className="ab-wrap">
          <div>
            <h2 id="security-cta-title">Can your system show where the rule is enforced?</h2>
            <p>Bring one access rule or one workflow. I’ll trace it from the screen to the data and set out what the conclusion is based on.</p>
            <p>Prefer to talk? Call or text <a className="ab-phone-link" href="tel:+17802785588">780-278-5588</a>, or email <a className="ab-email" href="mailto:bert@autobebesys.com">bert@autobebesys.com</a>.</p>
          </div>
          <Link className="ab-btn" to="/contact?topic=security">Discuss a security review <ArrowUpRight size={20} aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  );
}
