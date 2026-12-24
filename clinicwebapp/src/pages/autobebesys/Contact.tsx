import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle } from 'react-feather';
import EmailFallback from '../../components/EmailFallback';
import contactService from '../../services/contactService';

const topics = {
  strategy: 'AI strategy and budgeting',
  pilot: 'AI pilot or workflow automation',
  migration: 'Enterprise AI migration',
  security: 'Security and governance',
  demo: 'Product demo',
  support: 'App support',
  other: 'Other enquiry',
};

export default function Contact() {
  const messageRef = React.useRef<HTMLTextAreaElement>(null);
  const [params] = useSearchParams();
  const topic = params.get('topic') || '';
  const [status, setStatus] = useState<'idle' | 'empty' | 'sending' | 'error' | 'sent'>('idle');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) || '').trim();
    if (!read('message')) {
      event.currentTarget.querySelector('textarea')?.focus();
      setStatus('empty');
      return;
    }
    setStatus('sending');
    try {
      const result = await contactService.sendSupportMessage({
        name: read('name'), email: read('email'), subject: read('subject'), message: read('message'),
      });
      setStatus(result.success ? 'sent' : 'error');
    } catch {
      setStatus('error');
    }
  }

  return (
    <section className="ab-wrap ab-section ab-split ab-top">
      <div>
        <div className="ab-label">Contact</div>
        <h1>{topic === 'demo' ? 'Request a product demo' : 'Talk to Bert'}</h1>
        <p className="ab-lede">{topic === 'demo'
          ? 'Tell us which app you’d like to see and how your team works today.'
          : 'Which task takes too long? Tell me what your team does today and what you’d like to change.'}</p>
        <p>I’m based in Edmonton, Alberta, and work with small and midsize businesses across Canada.</p>
        <p><a className="ab-email" href="mailto:bert@autobebesys.com">bert@autobebesys.com</a></p>
        <p>Call or text: <a className="ab-phone-link" href="tel:+17802785588">780-278-5588</a></p>
        <p>For help with JoyTriage or AIBeautyLens, email <a className="ab-email" href="mailto:support@autobebesys.com">support@autobebesys.com</a>.</p>
      </div>
      {status === 'sent' ? (
        <div role="status" className="ab-form ab-soft">
          <CheckCircle size={32} />
          <h2>Message sent</h2>
          <p>Thanks for getting in touch. We’ll reply by email.</p>
          <button className="ab-btn" onClick={() => setStatus('idle')}>Send another message</button>
        </div>
      ) : (
        <form className="ab-form ab-soft" onSubmit={submit}>
          <label>Name<input name="name" autoComplete="name" required pattern=".*\S.*" maxLength={100} /></label>
          <label>Email<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
          <label>What can we help with?
            <select name="subject" required defaultValue={Object.entries(topics).find(([key]) => key === topic)?.[1] || ''}>
              <option value="" disabled>Choose a topic</option>
              {Object.values(topics).map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>Message<textarea ref={messageRef} name="message" rows={4} required maxLength={3000} aria-describedby="ab-hint" /></label>
          <small id="ab-hint">Please leave out patient records, client details and other confidential information.</small>
          {status === 'empty' && <p role="alert">Please enter a message.</p>}
          {status === 'error' && <EmailFallback subject="Autobebe enquiry" readMessage={() => messageRef.current?.value || ''} />}
          <button type="submit" className="ab-btn" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending…' : 'Send message'} <ArrowRight size={18} />
          </button>
        </form>
      )}
    </section>
  );
}
