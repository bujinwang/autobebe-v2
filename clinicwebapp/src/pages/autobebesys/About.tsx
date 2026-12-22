import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'react-feather';

export default function About() {
  return (
    <section className="ab-wrap ab-section ab-split ab-top">
      <div>
        <div className="ab-label">About Autobebe Systems</div>
        <h1>Meet Bert Wang</h1>
        <p className="ab-lede">I’m a solution architect and former CTO based in Edmonton. I started Autobebe Systems to give smaller Canadian businesses direct access to the kind of technical help large organizations have in-house.</p>
        <p>When you hire me, I work with your staff to find a useful first project. I design the integration, build the pilot and help you decide whether the results justify a wider rollout.</p>
        <p>We agree on the work and the budget for each stage. You can take the plan back to your own team or have me implement it with you.</p>
        <div className="ab-actions">
          <Link className="ab-btn" to="/contact">Discuss your project <ArrowUpRight size={19} /></Link>
        </div>
      </div>
      <div className="ab-list">
        <h2>Experience</h2>
        <article>
          <h3>Security and identity</h3>
          <p>My work includes Zero Trust architecture, identity governance and access controls based on roles and attributes for a platform serving more than 500,000 members.</p>
        </article>
        <article>
          <h3>Healthcare and insurance</h3>
          <p>At Saskatchewan Blue Cross, I helped move mainframe applications to digital services and designed integrations across eight systems. At Alberta Blue Cross, my work included benefits, billing and the migration of historical claims.</p>
        </article>
        <article>
          <h3>Legal software</h3>
          <p>As CTO and software architect at TimeSolv, I led engineering for a legal billing platform and worked on secure access and integrations with QuickBooks, Stripe and Office 365.</p>
        </article>
        <article>
          <h3>Education</h3>
          <p>I hold master’s degrees in pattern recognition and intelligent systems from Tsinghua University and petroleum engineering from the University of Alberta.</p>
        </article>
      </div>
    </section>
  );
}
