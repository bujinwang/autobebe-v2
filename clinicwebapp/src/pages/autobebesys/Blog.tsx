import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'react-feather';

export default function Blog() {
  return (
    <article className="ab-wrap ab-section ab-guide">
      <div className="ab-label">AI pilot guide</div>
      <h1>Is a first AI project worth the cost?</h1>
      <p className="ab-lede">Start with a job your team repeats often. Here’s how a small accounting team could test invoice entry before buying software for the whole business.</p>
      <div className="ab-list">
        <article>
          <h3>Measure the work today</h3>
          <p>Count invoices and time the whole process, including corrections. At 300 invoices a month, saving two minutes each frees up ten hours. That’s useful only if the team can put that time to work.</p>
        </article>
        <article>
          <h3>Set a limit on the pilot</h3>
          <p>Use a small batch of sample invoices, including duplicates and unusual layouts. Give the pilot read-only access to the test folder. Keep payment approval outside the pilot.</p>
        </article>
        <article>
          <h3>Check what the system misses</h3>
          <p>Ask staff to compare the extracted supplier, date, tax and total with each original. Count missed errors as well as minutes saved. Include time spent reviewing and fixing the results.</p>
        </article>
        <article>
          <h3>Make the decision</h3>
          <p>Compare the value of those hours with licence fees, usage charges, training and ongoing support. If the numbers work and the reviewers trust the process, expand to a second batch. Otherwise, adjust the pilot or stop.</p>
        </article>
      </div>
      <Link className="ab-link" to="/contact?topic=pilot">Discuss a pilot with Bert <ArrowRight size={18} /></Link>
    </article>
  );
}
