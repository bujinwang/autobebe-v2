import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'react-feather';

export default function NotFound() {
  return (
    <section className="ab-wrap ab-section ab-guide" aria-labelledby="not-found-title">
      <div className="ab-label">404 · Page not found</div>
      <h1 id="not-found-title">This page is not here.</h1>
      <p className="ab-lede">The page you requested does not exist or has moved.</p>
      <div className="ab-links">
        <Link className="ab-link" to="/">Back to the home page <ArrowRight size={18} aria-hidden="true" /></Link>
        <Link className="ab-link" to="/contact">Talk to Bert <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
