import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Compass, Cpu, Layers, Shield } from 'react-feather';

const HeroScene = React.lazy(() => import('./HeroScene'));

const services = [
  {
    title: 'AI strategy', icon: Compass,
    summary: 'Find the tasks where AI could save the most time. Compare the likely benefit with the full cost of running it.',
    outcome: 'A shortlist of opportunities ranked by cost, risk and effort, plus a budget for the first pilot.',
  },
  {
    title: 'AI pilots & automation', icon: Cpu,
    summary: 'Test a real task, such as reading invoices, routing requests or drafting replies, with the people who do it every day.',
    outcome: 'A working pilot and a comparison of handling time, error rates and review effort against your current process.',
  },
  {
    title: 'Enterprise AI migration', icon: Layers,
    summary: 'Connect AI to the systems you already use, from Microsoft 365 to custom software. Move one workflow at a time.',
    outcome: 'A phased rollout plan, tested integrations, staff training and a way to switch back if something goes wrong.',
  },
  {
    title: 'AI security & governance', icon: Shield,
    summary: 'Decide which records AI can read, where the data goes and which actions need a person’s approval.',
    outcome: 'A data flow map, access rules for each role and a checklist for reviewing vendors, logs and exceptions.',
  },
];

const safeguards = [
  ['Who can see the data?', 'Apply the same access rules to AI search as to the original systems. Test with different staff roles before rollout.'],
  ['Where does information go?', 'Map what leaves your network, check vendor retention settings and compare cloud and private hosting options.'],
  ['Who makes the final decision?', 'Keep approvals for sensitive actions in human hands. Record the recommendation, the reviewer and the outcome.'],
];

export default function Home() {
  const [showHeroScene, setShowHeroScene] = React.useState(false);

  React.useEffect(() => {
    if (process.env.NODE_ENV === 'test') return;
    const timer = window.setTimeout(() => setShowHeroScene(true), 450);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <section className="ab-hero" aria-labelledby="hero-title">
        <img className="ab-scene" src="/images/rockies.webp" fetchPriority="high" alt="" />
        {showHeroScene && (
          <React.Suspense fallback={null}>
            <HeroScene />
          </React.Suspense>
        )}
        <div className="ab-wrap">
          <div className="ab-kicker">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 0.8 14.3 5l2-1-1 7 3.4-3.4.5 2.1 3.6-.7-1.3 4 1.4.7-6.1 5 1 2.1-5.2-.9.2 3.5h-1.6l.2-3.5-5.2.9 1-2.1-6.1-5 1.4-.7-1.3-4 3.6.7.5-2.1L8.7 11l-1-7 2 1Z"/>
            </svg>
            Canadian AI consulting
          </div>
          <h1 id="hero-title">Enterprise AI,<br /><span>within reach.</span></h1>
          <p>AI strategy, migration and security for small and midsize Canadian businesses. Get hands-on help from a senior architect without big-firm fees.</p>
          <div className="ab-actions">
            <Link className="ab-btn" to="/contact">Discuss your project <ArrowUpRight size={20} aria-hidden="true" /></Link>
            <Link className="ab-link" to="/#services">Explore services <ArrowDown size={18} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      <section id="services" tabIndex={-1} className="ab-wrap ab-section" aria-labelledby="services-title">
        <div className="ab-label">Services</div>
        <h2 id="services-title">How we can help</h2>
        <div className="ab-services">
          {services.map(({ title, icon: Icon, summary, outcome }) => (
            <article key={title}>
              <Icon className="ab-icon" size={34} strokeWidth={1.6} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{summary}</p>
              <details>
                <summary>What you get</summary>
                <p>{outcome}</p>
              </details>
            </article>
          ))}
        </div>
      </section>

      <section id="case-study" tabIndex={-1} className="ab-soft" aria-labelledby="case-study-title">
        <div className="ab-wrap ab-section ab-split">
          <div>
            <div className="ab-label">Case study &nbsp; / &nbsp; Health insurance</div>
            <h2 id="case-study-title">Four minutes saved per claim</h2>
            <p>Claims staff used to read each document and enter the details by hand. Bert built a workflow that reads the document, extracts key fields and prepares the claim for review.</p>
            <p>Staff still check the result. An audit trail records each step, so a reviewer can trace a decision back to the original claim.</p>
            <div className="ab-links">
              <Link className="ab-link" to="/case-studies">Read the case studies <ArrowRight size={18} aria-hidden="true" /></Link>
              <Link className="ab-link" to="/blog">Plan your own pilot <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
          <figure className="ab-chart">
            <figcaption>Processing time per claim</figcaption>
            <div>Manual processing <strong>5 min</strong></div>
            <div className="ab-bar" />
            <div>AI with human review <strong>1 min</strong></div>
            <div className="ab-bar ab-short" />
            <small>Results from one Autobebe workflow.</small>
          </figure>
        </div>
      </section>

      <section id="security" tabIndex={-1} className="ab-wrap ab-section ab-split" aria-labelledby="security-title">
        <div>
          <div className="ab-label">Security &amp; experience</div>
          <h2 id="security-title">Keep control of your data</h2>
          <p>Founder Bert Wang designed identity and access controls for a platform serving over 500,000 members. His work with Zero Trust architecture in regulated industries shapes how we test every AI pilot.</p>
          <p>Recent security reviews for a Canadian software company cover access control, source-code review and source-code escrow. The notes are anonymous; client details are withheld. His work also includes privacy fixes, post-attack recovery, DDoS response and performance tuning. Where a review finds a gap, I fix it too — the same person, not another hand-off.</p>
          <div className="ab-links">
            <Link className="ab-link" to="/security">Read the security work <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link className="ab-link" to="/security/pen-testing">Why pen tests matter in the age of AI attacks <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link className="ab-link" to="/case-studies">Read the case studies <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link className="ab-link" to="/about">Meet Bert Wang <ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="ab-checklist">
          {safeguards.map(([question, answer]) => (
            <div key={question}>
              <Check size={21} aria-hidden="true" />
              <h3>{question}</h3>
              <p>{answer}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="ab-cta" aria-labelledby="cta-title">
        <div className="ab-wrap">
          <div>
            <h2 id="cta-title">What takes up your team’s time?</h2>
            <p>Bring one recurring task. We’ll discuss the cost, the risks and how to measure success before you commit to a rollout.</p>
          </div>
          <Link className="ab-btn" to="/contact">Talk to Bert <ArrowUpRight size={20} aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  );
}
