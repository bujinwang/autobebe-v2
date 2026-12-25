import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUp, ArrowUpRight, MessageCircle, RotateCcw, User, X } from 'react-feather';
import { ask, localReply, Turn } from './conversation';
import { referral, sensitive } from './rules';
import knowledge from './knowledge.json';
import ProjectBrief from './ProjectBrief';
import './project-chat.css';

type Mode = 'loading' | 'choice' | 'ai' | 'guide';
const starters = [
  'Where should we start with AI?',
  'Can we automate invoice entry?',
  'How do we keep client data private?',
  'What has Bert built before?',
];

export default function ProjectChat() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [mode, setMode] = useState<Mode>('loading');
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fallback, setFallback] = useState(false);
  const [review, setReview] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const last = turns[turns.length - 1];
  const chatting = mode === 'ai' || mode === 'guide';

  useEffect(() => {
    if (!open || mode !== 'loading') return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    let mounted = true;
    fetch('/api/project-chat', { credentials: 'omit', signal: controller.signal, redirect: 'error' })
      .then(res => res.ok ? res.json() : null)
      .then(info => { if (mounted) setMode(info?.enabled === true ? 'choice' : 'guide'); })
      .catch(() => { if (mounted) setMode('guide'); })
      .finally(() => window.clearTimeout(timer));
    return () => { mounted = false; controller.abort(); window.clearTimeout(timer); };
  }, [open, mode]);

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (!open) return;
    if (review) dialog.current?.querySelector<HTMLButtonElement>('.pc-brief button')?.focus();
    else if (chatting && window.matchMedia?.('(pointer: fine)').matches) input.current?.focus();
  }, [open, review, chatting]);

  useEffect(() => {
    if (scroll.current && turns.length) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [turns, busy, review, open]);

  function clear() {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setText('');
    setTurns([]);
    setError('');
    setReview(false);
    setFallback(false);
    setDraft(null);
    setMode('loading');
  }

  async function send(raw: string) {
    const question = raw.trim();
    if (!question || busy || !chatting) return;
    if (sensitive(question)) {
      setError('Remove contact details, IDs and secrets. You can enter your email separately when you ask Bert.');
      input.current?.focus();
      return;
    }
    setError('');
    setText('');
    const controller = new AbortController();
    pending.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 23000);
    let turn: Turn;
    try {
      if (mode === 'guide' || referral(question)) {
        turn = localReply(question, turns);
      } else {
        setBusy(true);
        turn = await ask(question, turns, controller.signal);
      }
    } catch {
      if (pending.current !== controller) return;
      setMode('guide');
      setFallback(true);
      turn = localReply(question, turns);
    } finally {
      window.clearTimeout(timer);
    }
    if (pending.current !== controller) return;
    pending.current = null;
    setBusy(false);
    setTurns(current => [...current.slice(-19), turn]);
    if (draft !== null && draft === last?.brief) setDraft(null);
  }

  function handoff() {
    if (draft === null) setDraft(last?.brief || (last?.refer ? '' : last?.question || ''));
    setReview(true);
  }

  return (
    <>
      <button className="pc-launch" type="button" aria-haspopup="dialog" aria-label="Ask about a project"
        onClick={() => { dialog.current?.showModal(); setOpen(true); }}>
        <MessageCircle size={21} aria-hidden="true" /><span>Ask about a project</span>
      </button>
      <dialog className="pc-panel" aria-labelledby="pc-title" ref={dialog} onClose={() => setOpen(false)}>
        <div className="pc-head">
          <img src="/summit.svg" width="34" alt="" />
          <div><strong id="pc-title">Project assistant</strong>
            <span>{review ? 'Autobebe Systems' : mode === 'ai' ? 'AI chat' : mode === 'guide' ? 'Guided answers' : 'Autobebe Systems'}</span>
          </div>
          {!review && chatting && <button type="button" title="Clear and start over" aria-label="Clear and start over" onClick={clear}><RotateCcw size={17} /></button>}
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close project assistant"><X size={22} /></button>
        </div>
        {review ? <ProjectBrief draft={draft || ''} changeDraft={setDraft} back={() => setReview(false)}
          done={() => { dialog.current?.close(); clear(); }} /> : (
          <>
            <div className="pc-scroll" ref={scroll}>
              {!turns.length && !busy && <div className="pc-intro">
                <h3>What’s slowing your team down?</h3>
                <p>Describe one task. I can suggest a small pilot, share Bert’s experience or help you prepare a brief for him.</p>
                {mode === 'loading' && <p role="status">Opening the guide…</p>}
                {mode === 'choice' && <>
                  <p className="pc-notice">AI chat uses DeepSeek to answer. Your message and up to four recent exchanges are sent for processing, possibly outside Canada. AI can make mistakes — please leave out personal, patient and confidential details.</p>
                  <button type="button" className="pc-action" onClick={() => setMode('ai')}>Start AI chat <ArrowRight size={18} /></button>
                  <button type="button" className="pc-text" onClick={() => setMode('guide')}>Use the local guide instead</button>
                </>}
                {chatting && <div className="pc-starters">
                  {starters.map(q => <button key={q} type="button" onClick={() => send(q)}>{q} <ArrowRight size={16} /></button>)}
                </div>}
              </div>}
              <div role="log" aria-label="Conversation" aria-live="polite">
                {turns.map((turn, i) => {
                  const card = knowledge[turn.topic];
                  return <div key={i} className="pc-turn">
                    <div className="pc-user">{turn.question}</div>
                    <div className="pc-by">{turn.via}</div>
                    <div className="pc-answer">{turn.answer}</div>
                    {!turn.refer && <a className="pc-source" href={card.href} target="_blank" rel="noreferrer">
                      {card.title} <ArrowUpRight size={14} aria-hidden="true" />
                    </a>}
                  </div>;
                })}
                {busy && <div className="pc-by" role="status">Thinking…</div>}
              </div>
              {fallback && <div className="pc-notice" role="status">
                AI unavailable. The local guide is answering on this device.
                <button type="button" className="pc-text" disabled={busy}
                  onClick={() => { setFallback(false); setMode('ai'); }}>Resume DeepSeek for my next question</button>
              </div>}
              {last?.refer && !busy && <button type="button" className="pc-action" onClick={handoff}>Review a brief for Bert <ArrowRight size={17} /></button>}
            </div>
            {chatting && <form className="pc-compose" onSubmit={e => { e.preventDefault(); send(text); }}>
              {error && <div role="alert">{error}</div>}
              <div className="pc-field">
                <textarea ref={input} aria-label="Project question" rows={2} maxLength={700} value={text}
                  onChange={e => { setText(e.target.value); setError(''); }}
                  placeholder="Describe a workflow or ask a question…"
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(text);
                    }
                  }} />
                <button type="submit" aria-label="Send question" disabled={busy || !text.trim()}><ArrowUp size={18} /></button>
              </div>
              <small>{mode === 'ai' ? 'DeepSeek processes this chat. Keep it non-confidential.' :
                'Guide replies use this site’s examples on your device.'}</small>
            </form>}
            <div className="pc-bottom">
              <button className="pc-text" type="button" onClick={handoff} disabled={busy}><User size={15} /> Ask Bert directly</button>
              <a href="/privacy" target="_blank" rel="noreferrer">Privacy <ArrowUpRight size={13} /></a>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
