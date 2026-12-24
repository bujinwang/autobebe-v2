'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Mailjet = require('node-mailjet');
const { supportController } = require('../dist/controllers/supportController');

const form = {
  name: 'Example <team>', email: 'test@example.org',
  subject: 'Project brief for Bert Wang', message: 'Review <invoices> & totals.',
};
async function submit(body = form) {
  const response = {
    code: 200,
    status(value) { this.code = value; return this; },
    json(result) { this.data = result; return this; },
  };
  await supportController.sendSupportMessage({ body }, response);
  return response;
}

// Never contact the provider, read local credentials or start a database.
test('the support endpoint validates a reviewed brief and contains provider failures', async t => {
  const logs = [];
  const requests = [];
  let respond;
  t.mock.method(console, 'error', (...args) => logs.push(args));
  t.mock.method(Mailjet, 'apiConnect', () => ({
    post() { return { request: async body => { requests.push(body); return respond(); } }; },
  }));
  delete process.env.MJ_APIKEY_PUBLIC;
  delete process.env.MJ_APIKEY_PRIVATE;

  await t.test('missing credentials fail without an outbound request', async () => {
    const result = await submit();
    assert.equal(result.code, 500);
    assert.equal(result.data.success, false);
    assert.equal(requests.length, 0);
  });

  process.env.MJ_APIKEY_PUBLIC = 'fake-public-for-unit-test';
  process.env.MJ_APIKEY_PRIVATE = 'fake-private-for-unit-test';
  respond = () => ({ body: { Messages: [{ Status: 'success' }] } });

  await t.test('invalid fields cannot trigger delivery', async () => {
    const count = requests.length;
    for (const entry of [null, {name:'   '}, {email:'bad'}, {email:['test@example.org']},
      {subject:'Support\r\nBcc: other@example.org'}, {message:' '.repeat(10)}, {message:'x'.repeat(3001)}]) {
      const result = await submit(entry && {...form, ...entry});
      assert.equal(result.code, 400);
    }
    assert.equal(requests.length, count);
  });
  await t.test('sends once to Bert, escapes the message and uses the visitor as Reply-To', async () => {
    const count = requests.length;
    const result = await submit({...form, to:'ignored@example.org', history:'do not attach'});
    assert.equal(result.code, 200);
    assert.equal(result.data.success, true);
    assert.equal(requests.length, count + 1);
    const {Messages} = requests.at(-1);
    assert.equal(Messages.length, 1);
    assert.deepEqual(Messages[0].To.map(to => to.Email), ['bert@autobebesys.com']);
    assert.equal(Messages[0].ReplyTo.Email, form.email);
    assert.equal(Messages[0].Subject, 'Support Request: Project brief for Bert Wang');
    assert.match(Messages[0].HTMLPart, /&lt;invoices&gt; &amp; totals/);
    assert.doesNotMatch(JSON.stringify(Messages), /do not attach|ignored@example/);
  });
  await t.test('no receipt for a missing or rejected Mailjet status', async () => {
    for (const Messages of [undefined, [], [{}], [{Status:'error', ErrorMessage:'fake-provider-detail'}]]) {
      respond = () => ({body:{Messages}});
      const result = await submit();
      assert.equal(result.code, 500);
      assert.equal(result.data.success, false);
    }
  });
  await t.test('HTTP errors never expose request data, headers or provider messages', async () => {
    respond = () => { throw Object.assign(new Error('fake-provider-detail'), {
      statusCode: 401, config: { auth: { password: process.env.MJ_APIKEY_PRIVATE }, data: form },
      response: { data: 'fake-provider-detail' }
    }); };
    const result = await submit();
    assert.equal(result.code, 500);
    assert.equal(result.data.success, false);
    assert.ok(logs.length > 0);
    assert.ok(logs.flat().every(value => typeof value === 'string' || typeof value === 'number'));
    assert.doesNotMatch(JSON.stringify([result.data,logs]), /fake-|test@example|invoices|Example|Project brief/);
  });
});
