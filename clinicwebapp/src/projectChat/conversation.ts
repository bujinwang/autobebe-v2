import knowledge from './knowledge.json';
import { referral, sensitive } from './rules';

export type Topic = keyof typeof knowledge;
export type Reply = { answer: string; brief: string; topic: Topic; refer: boolean };
export type Turn = Reply & { question: string; via: 'Guide' | 'DeepSeek' | 'Autobebe' };

const matches: Array<[Topic, RegExp]> = [
  ['security', /secur|privac|attack|threat|safe|governance|compliance|sensitive|confidential|breach|escrow|data residenc|access control|zero trust|data in canada/i],
  ['claims', /claim|case study|insur|ocr/i],
  ['health', /healthcare|health care|fhir|hl7|clinic|medical|emr/i],
  ['architecture', /architect|cloud|\bcto\b|mentor|leadership|resume|résumé|\bcv\b|aws|azure|devops|manufacturing|\.net|java|technology stack/i],
  ['products', /joytriage|beautylens|triage|patient|demo|your apps/i],
  ['billing', /billing|invoice|timesolv|quickbooks|accounting|stripe|payable/i],
  ['search', /\bsearch\b|knowledge|polic(?:y|ies)|find documents|sharepoint|\brag\b/i],
  ['integration', /integrat|api\b|legacy|migrat|moderni|mainframe|connect|erp|\bcrm\b|blue cross/i],
  ['operations', /inbox|e-?mail|ticket|requests|customer service|support|outlook|reply/i],
  ['experience', /bert|background|experience|qualif|built|education|credentials|about you|who are you/i],
  ['strategy', /pilot|where.*start|budget|afford|cost|worth|roi|strategy|first project/i],
];

function hours(text: string) {
  const volume = text.match(/\b(\d[\d,]*)\s*(?:claims?|invoices?|tasks?|tickets?|documents?|requests?|messages?|emails?|items?)?\s*(?:a|per|each|\/)\s*(day|week|month)\b/i);
  const minutes = text.match(/\b(\d+(?:\.\d+)?)\s*min(?:ute)?s?\b/i);
  if (!volume || !minutes) return '';
  const count = Number(volume[1].replace(/,/g, ''));
  const total = count * Number(minutes[1]) / 60;
  if (!(total > 0 && total < 1e7)) return '';
  return 'If each item takes ' + minutes[1] + ' minutes, ' + count.toLocaleString('en-CA') +
    ' items take about ' + total.toLocaleString('en-CA', { maximumFractionDigits: 1 }) + ' staff hours per ' +
    volume[2].toLowerCase() + '. That’s the current workload. A pilot should measure how much time is left after review and corrections.';
}

export function localReply(question: string, turns: Turn[]): Turn {
  const previous = turns[turns.length - 1];
  const reason = referral(question);
  const namedTopic = /blue cross/i.test(question) ? 'integration' :
    /timesolv/i.test(question) ? 'billing' : /degrees?|university|education|tsinghua/i.test(question) ? 'experience' : null;
  const topic = namedTopic || matches.find(([, re]) => re.test(question))?.[0] || previous?.topic || 'strategy';
  const card = knowledge[topic];
  const prior = turns.filter(t => t.topic === topic && !t.refer);
  const calculation = hours(question) || hours([question, prior[prior.length - 1]?.question].join(' '));
  const about = /bert|background|experience|built|past work|case study|example|who|done before|worked on/i.test(question);
  let answer: string;
  if (reason) answer = reason;
  else if (calculation && /\d/.test(question)) answer = calculation + ' What error or exception would still need a person to check?';
  else if (topic === 'claims' && /minutes?|time (?:did|saved)|how (?:much|long)|faster|before.and.after/i.test(question)) {
    answer = 'The team saved four minutes per claim, from five minutes to one. Staff still reviewed the extracted fields and kept an audit trail. That result was specific to this workflow.';
  } else if (topic === 'claims' && /client|company|who was|named/i.test(question)) {
    answer = 'The claims case study does not name the client. ' + card.experience;
  } else if (namedTopic || about || !prior.length) {
    const includeExperience = namedTopic || about || ['products', 'experience', 'security', 'claims', 'integration', 'architecture', 'health'].includes(topic);
    answer = [includeExperience && card.experience, !about && card.pilot, card.question].filter(Boolean).join('\n\n');
  } else if (prior.length === 1) {
    answer = card.pilot + '\n\nHow many items do you handle, and how long does each take? For example, “300 invoices per month, 5 minutes each”.';
    if (prior[0].answer.includes(card.pilot)) answer = answer.split('\n\n')[1];
  } else if (prior.length === 2) {
    answer = 'Choose a small set of typical and unusual examples. Track time after review, the mistakes staff catch and the ones they miss. What result would make the trial worth expanding?';
  } else {
    answer = 'The guide covers common project patterns. For a recommendation based on your systems, review your project brief and add any constraints Bert should consider.';
  }
  // Keep the handoff scoped to visitor-provided project details, never the full transcript.
  const brief = reason ? (previous?.brief || '') :
    about || namedTopic ? '' : [prior[prior.length - 1]?.brief, question].filter(Boolean).join('\n');
  return { question, answer, topic, brief: brief.slice(0, 2500), refer: !!reason || prior.length >= 3, via: reason ? 'Autobebe' : 'Guide' };
}

export async function ask(question: string, turns: Turn[], signal: AbortSignal): Promise<Turn> {
  const history = turns.slice(-4).map(t => ({ question: t.question, answer: t.answer.slice(0, 1100) }));
  const response = await fetch('/api/project-chat', {
    method: 'POST', signal, credentials: 'omit', redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ consent: true, history, question }),
  });
  if (!response.ok) throw new Error('Chat unavailable');
  const reply: Reply = await response.json();
  if (typeof reply.answer !== 'string' || !reply.answer.trim() || typeof reply.brief !== 'string'
    || typeof reply.refer !== 'boolean' || !Object.prototype.hasOwnProperty.call(knowledge, reply.topic)
    || sensitive(reply.answer) || sensitive(reply.brief)) throw new Error('Invalid reply');
  return { ...reply, question, via: 'DeepSeek' };
}
