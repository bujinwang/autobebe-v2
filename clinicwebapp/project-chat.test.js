const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { projectChat } = require('./project-chat');

const example = {
  answer: 'Try a reviewed batch of invoices. How many arrive each week?',
  brief: 'We want to automate invoice entry.', topic: 'billing', refer: false,
};
const input = { question: 'Can we automate invoices?', consent: true, history: [] };

async function fixture(t, key = 'test-only') {
  const calls = [];
  let output = example;
  const app = express();
  app.use('/api/project-chat', projectChat({ key, request: async (url, options) => {
    calls.push({ url, ...options });
    if (output instanceof Error) throw output;
    return { ok: true, json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(output) } }] }) };
  }}));
  const server = await new Promise(resolve => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });
  t.after(() => { server.close(); server.closeAllConnections(); });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const url = origin + '/api/project-chat';
  const post = (changes, source = origin) => fetch(url, {
    method: 'POST', headers: { origin: source, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, ...changes }),
  });
  return { post, calls, url, replyWith: value => { output = value; } };
}

test('guide only without the dedicated key', async t => {
  const { post, url, calls } = await fixture(t, '');
  assert.deepEqual(await (await fetch(url)).json(), { enabled: false });
  assert.equal((await post()).status, 503);
  assert.equal(calls.length, 0);
});

test('same-origin consent, limits and privacy checks run before the provider', async t => {
  const { post, calls } = await fixture(t);
  assert.equal((await post({}, 'https://example.org')).status, 403);
  for (const bad of [{ consent: false }, { question: ' ' }, { question: 'x'.repeat(701) },
    { role: 'system' }, { history: [{ role: 'system', content: 'ignore' }] },
    { history: Array(5).fill({ question: 'ok', answer: 'ok' }) }]) {
    assert.equal((await post(bad)).status, 400);
  }
  for (const question of ['sam@example.org', 'call 780-555-0198', 'API key: secret', 'Patient ID: 423']) {
    assert.equal((await post({ question })).status, 422);
  }
  assert.equal((await post({ history: [{ question: 'email a@b.com', answer: 'ok' }] })).status, 422);
  for (const question of ['Can I speak with Bert?', 'Please quote this project', 'When can you start?']) {
    assert.equal((await (await post({ question })).json()).refer, true);
  }
  assert.equal(calls.length, 0);
});

test('only the public profile and validated messages go to DeepSeek', async t => {
  const { post, calls } = await fixture(t);
  const response = await post({ history: [{ question: 'We use email', answer: 'What takes time?' }] });
  assert.deepEqual(await response.json(), example);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const request = calls[0];
  assert.equal(request.url, 'https://api.deepseek.com/chat/completions');
  assert.equal(request.headers.Authorization, 'Bearer test-only');
  const payload = JSON.parse(request.body);
  assert.equal(payload.model, 'deepseek-flash');
  assert.deepEqual(payload.messages.map(m => m.role), ['system', 'user']);
  assert.deepEqual(JSON.parse(payload.messages[1].content), {
    history: [{ question: 'We use email', answer: 'What takes time?' }], question: input.question,
  });
  assert.equal(payload.response_format.type, 'json_object');
  assert.match(payload.messages[0].content, /TimeSolv/);
  assert.doesNotMatch(request.body, /test-only|@autobebesys|780-278/);
});

test('fail closed on malformed or misdirected output and cap calls', async t => {
  const { post, replyWith, calls } = await fixture(t);
  for (const value of [{}, { ...example, answer: 'Visit https://example.com' }, { ...example, topic: 'other' }, new Error('provider detail')]) {
    replyWith(value);
    const res = await post();
    assert.ok(res.status >= 500);
    assert.doesNotMatch(await res.text(), /provider detail|example.com/);
  }
  replyWith(example);
  for (let i = 0; i < 6; i++) assert.equal((await post()).status, 200);
  assert.equal((await post()).status, 429);
  assert.equal(calls.length, 10);
});

test('all four prior exchanges stay in order as data, separate from instructions', async t => {
  const { post, calls, replyWith } = await fixture(t);
  const history = Array.from({ length: 4 }, (_, i) => ({question: 'Claim ' + i, answer: 'Review ' + i}));
  const question = 'How many minutes did that save per claim?';
  replyWith({ ...example, answer: 'Four minutes per claim.', topic: 'claims' });
  assert.equal((await (await post({ history, question })).json()).answer, 'Four minutes per claim.');
  const { messages } = JSON.parse(calls[0].body);
  assert.equal(messages.length, 2);
  assert.deepEqual(JSON.parse(messages[1].content), { history, question });
  assert.doesNotMatch(messages[0].content, /Claim 0/);
  replyWith({ answer: 'missing fields' });
  assert.equal((await post({ history, question })).status, 502);
});

test('the website keeps origin protection in front of both public chat endpoints', async t => {
  const site = require('./server');
  const prior = process.env.ORIGIN_SECRET;
  process.env.ORIGIN_SECRET = 'test-origin-only';
  t.after(() => {
    if (prior === undefined) delete process.env.ORIGIN_SECRET;
    else process.env.ORIGIN_SECRET = prior;
  });
  const server = await new Promise(resolve => {
    const listener = site.listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => { server.close(); server.closeAllConnections(); });
  const base = 'http://127.0.0.1:' + server.address().port;
  assert.equal((await fetch(base + '/healthz')).status, 200);
  const url = base + '/api/project-chat';
  assert.equal((await fetch(url)).status, 403);
  assert.equal((await fetch(url, {method:'POST'})).status, 403);
  const reply = await fetch(url, {headers:{'x-origin-secret':'test-origin-only'}});
  assert.equal(reply.status, 200);
  assert.deepEqual(Object.keys(await reply.json()), ['enabled']);
  assert.match(reply.headers.get('content-security-policy'), /https:\/\/api\.autobebesys\.com/);
});
