import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'react-feather';

export default function Careers() {
  return (
    <section className="ab-wrap ab-section ab-guide">
      <div className="ab-label">Careers</div>
      <h1>Working with Autobebe</h1>
      <p className="ab-lede">Autobebe is an independent consultancy in Edmonton. To ask about working together, tell Bert about your experience with AI, software integration or security.</p>
      <Link className="ab-link" to="/contact?topic=other">Get in touch <ArrowRight size={18} /></Link>
    </section>
  );
}
