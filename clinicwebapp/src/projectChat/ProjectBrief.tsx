import React, { useState } from 'react';
import { ArrowLeft, ArrowUpRight, CheckCircle, Mail, Phone } from 'react-feather';
import EmailFallback from '../components/EmailFallback';
import contactService from '../services/contactService';

type Props = { draft: string; changeDraft: (draft: string) => void; back: () => void; done: () => void };

export default function ProjectBrief({ draft, changeDraft, back, done }: Props) {
  const [status, setStatus] = useState<'editing' | 'sending' | 'sent' | 'failed'>('editing');
  const sending = status === 'sending';
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !draft.trim()) return;
    const fields = new FormData(event.currentTarget);
    setStatus('sending');
    try {
      const result = await contactService.sendSupportMessage({
        name: String(fields.get('name')).trim(),
        email: String(fields.get('email')).trim(),
        subject: 'Project brief for Bert Wang',
        message: draft.trim(),
      });
      setStatus(result.success ? 'sent' : 'failed');
    } catch {
      setStatus('failed');
    }
  }

  if (status === 'sent') return (
    <div className="pc-scroll pc-receipt" role="status">
      <CheckCircle size={36} aria-hidden="true" />
      <h3>Brief sent to Bert</h3>
      <p>He can reply at the email address you provided.</p>
      <button className="pc-action" onClick={done}>Finish and clear chat</button>
    </div>
  );
  return (
    <div className="pc-scroll pc-brief">
      <button type="button" className="pc-text" disabled={sending} onClick={back}><ArrowLeft size={16} /> Back to chat</button>
      <h3>Ask Bert directly</h3>
      <div className="pc-links">
        <a href="mailto:bert@autobebesys.com"><Mail size={15} /> Email Bert</a>
        <a href="tel:+17802785588"><Phone size={15} /> 780-278-5588</a>
      </div>
      <form onSubmit={submit}>
        <label>Project brief
          <textarea required maxLength={3000} rows={5} placeholder="What would you like Bert to help with?"
            value={draft} disabled={sending} onChange={e => changeDraft(e.target.value)} />
        </label>
        <label>Name<input name="name" required pattern=".*\S.*" maxLength={100} autoComplete="name" disabled={sending} /></label>
        <label>Reply email<input type="email" name="email" required maxLength={254} autoComplete="email" disabled={sending} /></label>
        <small>Review the draft and remove confidential details. Only these fields go to Bert when you send. The form does not share your contact details with DeepSeek.</small>
        {status === 'failed' && <EmailFallback subject="Project brief for Bert Wang" readMessage={() => draft} />}
        <button type="submit" className="pc-action" disabled={sending || !draft.trim()}>
          {sending ? 'Sending…' : 'Send brief to Bert'} <ArrowUpRight size={18} />
        </button>
      </form>
    </div>
  );
}
