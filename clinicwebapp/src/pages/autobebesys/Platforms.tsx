import React from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowUpRight } from 'react-feather';

const apps = [
  {
    name: 'JoyTriage',
    description: 'Patient intake and symptom summaries for clinical review.',
    ios: 'https://apps.apple.com/ca/app/joytriage/id6743717260',
  },
  {
    name: 'AIBeautyLens',
    description: 'AI-assisted skin analysis and reports for aesthetic consultations.',
    ios: 'https://apps.apple.com/ca/app/aibeautylens/id6744707751',
  },
];

export default function Platforms() {
  return (
    <section className="ab-wrap ab-section">
      <div className="ab-label">Autobebe products</div>
      <h1>Our apps</h1>
      <div className="ab-actions">
        <Link className="ab-btn" to="/login">Clinic sign-in <ArrowUpRight size={18} /></Link>
        <Link className="ab-link" to="/demo">Request a product demo <ArrowUpRight size={18} /></Link>
      </div>
      <div className="ab-apps">
        {apps.map(app => (
          <article className="ab-soft" key={app.name}>
            <div>
              <h2>{app.name}</h2>
              <p>{app.description}</p>
              <div className="ab-stores">
                <a href={app.ios}>App Store <ArrowUpRight size={16} /></a>
              </div>
            </div>
            <figure>
              <QRCodeSVG size={118} value={app.ios} marginSize={4} title={app.name + ' on the App Store'} />
              <figcaption>Scan for iOS</figcaption>
            </figure>
          </article>
        ))}
      </div>
      <p>For app support, email <a className="ab-email" href="mailto:support@autobebesys.com">support@autobebesys.com</a>.</p>
    </section>
  );
}
