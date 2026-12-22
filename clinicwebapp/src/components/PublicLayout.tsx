import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'react-feather';
import '../styles/consulting.css';

const links = [
  ['Services', '/#services'],
  ['Case study', '/#case-study'],
  ['Security', '/#security'],
  ['About', '/about'],
];

const titles: Record<string, string> = {
  '/': 'Enterprise AI Consulting & Migration in Canada',
  '/contact': 'Contact Bert Wang',
  '/about': 'About Bert Wang',
  '/platforms': 'JoyTriage & AIBeautyLens',
  '/privacy': 'Privacy Policy',
  '/blog': 'Planning your first AI pilot',
  '/careers': 'Working with Autobebe',
};

function Brand() {
  return (
    <Link to="/" className="ab-brand" aria-label="Autobebe Systems home">
      <img src="/summit.svg" width="40" height="35" alt="" />
      <span>Autobebe <span>Systems</span></span>
    </Link>
  );
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const { pathname, hash, key } = useLocation();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(false);
    const original = document.title;
    document.title = (titles[pathname] || 'AI Consulting') + ' | Autobebe Systems';
    const target = hash && document.getElementById(hash.slice(1));
    if (target) {
      target.scrollIntoView();
      target.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
    }
    return () => { document.title = original; };
  }, [pathname, hash, key]);

  return (
    <div className="ab-site">
      <a href="#main" className="ab-skip">Skip to content</a>
      <header className="ab-header" onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
        <div className="ab-wrap ab-toolbar">
          <Brand />
          <button className="ab-menu" type="button" ref={toggle}
            aria-controls="ab-links" aria-expanded={open}
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
          <nav id="ab-links" aria-label="Main" className={open ? 'is-open' : ''}>
            {links.map(([name, url]) => (
              <Link key={url} to={url} aria-current={pathname + hash === url ? 'location' : undefined}>
                {name}
              </Link>
            ))}
            <Link to="/login" className="ab-mobile-login">Clinic sign-in</Link>
          </nav>
          <Link className="ab-outline" to="/contact">Get in touch <ArrowUpRight size={17} /></Link>
        </div>
      </header>
      <main id="main" tabIndex={-1}>{children}</main>
      <footer className="ab-footer">
        <div className="ab-wrap">
          <div className="ab-foot-row">
            <Brand />
            <nav aria-label="Footer">
              <Link to="/blog">AI pilot guide</Link>
              <Link to="/platforms">Our apps</Link>
              <Link to="/login">Clinic sign-in</Link>
              <Link to="/privacy">Privacy</Link>
              <Link to="/contact">Contact</Link>
            </nav>
          </div>
          <div className="ab-foot-row">
            <span>© {new Date().getFullYear()} Autobebe Systems Ltd.</span>
            <span>Edmonton, Alberta, Canada</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
