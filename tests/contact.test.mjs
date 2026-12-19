// node --test    (no network: Turnstile and Resend are faked)
import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost, onRequest } from '../functions/api/contact.js';

const ENV = { RESEND_API_KEY: 'k', CONTACT_FROM: 'Site <noreply@example.com>', CONTACT_EMAIL: 'me@example.com', TURNSTILE_SECRET_KEY: 's' };
const GOOD = { name: 'Ann', email: 'ann@example.com', company: 'Plant', fleet: '11-50', message: 'Ten XP machines', turnstileToken: 't' };
const SITE = 'https://legacyiotcontrol.pages.dev';

async function send(body, { env = ENV, origin = SITE, human = true, mailStatus = 200 } = {}) {
  const mails = [];
  const real = globalThis.fetch;
  const quiet = console.error;
  console.error = () => {};
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('siteverify')) return Response.json({ success: human });
    if (mailStatus === 'down') throw new Error('network');
    mails.push(JSON.parse(init.body));
    return new Response('{}', { status: mailStatus });
  };
  try {
    const request = new Request(`${SITE}/api/contact`, {
      method: 'POST', headers: origin ? { Origin: origin } : {}, body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const res = await onRequestPost({ request, env });
    return { status: res.status, data: await res.json(), mails };
  } finally {
    globalThis.fetch = real;
    console.error = quiet;
  }
}

test('a valid message is mailed with reply-to set to the visitor', async () => {
  const r = await send(GOOD);
  assert.equal(r.status, 200);
  assert.equal(r.mails.length, 1);
  assert.equal(r.mails[0].reply_to, 'ann@example.com');
  assert.deepEqual(r.mails[0].to, ['me@example.com']);
  assert.match(r.mails[0].text, /Machines: 11-50/);
});

test('other origins, http and no origin are refused', async () => {
  for (const origin of ['https://evil.example', 'https://evillegacyiotcontrol.pages.dev', 'http://legacyiotcontrol.pages.dev', null]) {
    const r = await send(GOOD, { origin });
    assert.equal(r.status, 403, String(origin));
    assert.equal(r.mails.length, 0);
  }
});

test('preview copies and a custom domain are accepted', async () => {
  assert.equal((await send(GOOD, { origin: 'https://abc.legacyiotcontrol.pages.dev' })).status, 200);
  assert.equal((await send(GOOD, { origin: 'https://example.eu', env: { ...ENV, SITE_HOST: 'example.eu' } })).status, 200);
});

test('a failed bot check or missing token sends nothing', async () => {
  for (const r of [await send(GOOD, { human: false }), await send({ ...GOOD, turnstileToken: '' })]) {
    assert.equal(r.status, 403);
    assert.equal(r.data.error, 'captcha_failed');
    assert.equal(r.mails.length, 0);
  }
});

test('missing, malformed and oversized fields are refused', async () => {
  assert.equal((await send({ ...GOOD, message: ' ' })).data.error, 'missing_fields');
  assert.equal((await send({ ...GOOD, email: 'nope' })).data.error, 'invalid_fields');
  assert.equal((await send({ ...GOOD, message: 'x'.repeat(5001) })).data.error, 'invalid_fields');
  for (const bad of ['{', 'null', '5']) assert.equal((await send(bad)).status, 400);
});

test('the honeypot pretends success and sends nothing', async () => {
  const r = await send({ ...GOOD, botcheck: 'x' });
  assert.equal(r.status, 200);
  assert.equal(r.mails.length, 0);
});

test('line breaks cannot reach the subject or add fields', async () => {
  const r = await send({ ...GOOD, name: 'Ann\r\nBcc: x@example.com', fleet: 'anything' });
  assert.doesNotMatch(r.mails[0].subject, /[\r\n]/);
  assert.match(r.mails[0].text, /Machines: not stated/);
});

test('missing settings and mail failures are reported, not hidden', async () => {
  assert.equal((await send(GOOD, { env: { ...ENV, CONTACT_FROM: '' } })).data.error, 'not_configured');
  assert.equal((await send(GOOD, { mailStatus: 500 })).status, 502);
  assert.equal((await send(GOOD, { mailStatus: 'down' })).status, 502);
});

test('other methods get 405', () => assert.equal(onRequest().status, 405));
