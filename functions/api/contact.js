/**
 * POST /api/contact - contact form handler (Cloudflare Pages Function).
 *
 * Flow: same-site origin check -> parse + validate -> honeypot -> Turnstile -> Resend.
 *
 * Environment variables (Cloudflare Pages project -> Settings):
 *   RESEND_API_KEY        secret, Resend key with "Sending access" for the sender's domain only
 *   CONTACT_FROM          sender on a domain verified in Resend, e.g. Website <noreply@example.com>
 *   CONTACT_EMAIL         where messages are delivered
 *   TURNSTILE_SECRET_KEY  secret of the Turnstile widget used on the page
 *   SITE_HOST             optional, a custom domain to accept besides *.pages.dev
 */

const PAGES_HOST = 'legacyiotcontrol.pages.dev';
const FLEETS = ['1-10', '11-50', '51-200', '200+'];
const LIMITS = { name: 100, email: 200, company: 150, message: 5000 };
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

export async function onRequestPost({ request, env }) {
  if (!isAllowedOrigin(request, env)) {
    return reply(403, { ok: false, error: 'forbidden' });
  }
  if (!env.RESEND_API_KEY || !env.CONTACT_FROM || !env.CONTACT_EMAIL || !env.TURNSTILE_SECRET_KEY) {
    console.error('contact: missing environment variables');
    return reply(500, { ok: false, error: 'not_configured' });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  if (!body || typeof body !== 'object') {
    return reply(400, { ok: false, error: 'bad_request' });
  }

  // Honeypot: bots fill the hidden field. Pretend success so they learn nothing.
  if (clean(body.botcheck)) {
    return reply(200, { ok: true });
  }

  const name = clean(body.name);
  const email = clean(body.email);
  const company = clean(body.company);
  const fleet = FLEETS.includes(body.fleet) ? body.fleet : 'not stated';
  const message = String(body.message ?? '').trim();

  if (!name || !email || !message) {
    return reply(422, { ok: false, error: 'missing_fields' });
  }
  if (
    name.length > LIMITS.name ||
    email.length > LIMITS.email ||
    company.length > LIMITS.company ||
    message.length > LIMITS.message ||
    !EMAIL_RE.test(email)
  ) {
    return reply(422, { ok: false, error: 'invalid_fields' });
  }

  const ip = request.headers.get('CF-Connecting-IP');
  if (!(await verifyTurnstile(clean(body.turnstileToken), env.TURNSTILE_SECRET_KEY, ip))) {
    return reply(403, { ok: false, error: 'captcha_failed' });
  }

  // Plain text only, so nothing a visitor types can become markup in the mail.
  let res;
  try {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.CONTACT_FROM,
        to: [env.CONTACT_EMAIL],
        reply_to: email,
        subject: `Legacy IoT Control: message from ${name}${company ? `, ${company}` : ''}`.slice(0, 200),
        text: [`Name: ${name}`, `E-mail: ${email}`, `Company: ${company || 'not stated'}`, `Machines: ${fleet}`, '', message].join('\n'),
      }),
    });
  } catch (err) {
    console.error('contact: Resend unreachable', err);
    return reply(502, { ok: false, error: 'send_failed' });
  }
  if (!res.ok) {
    console.error('contact: Resend error', res.status);
    return reply(502, { ok: false, error: 'send_failed' });
  }
  return reply(200, { ok: true });
}

export function onRequest() {
  return reply(405, { ok: false, error: 'method_not_allowed' }, { Allow: 'POST' });
}

function isAllowedOrigin(request, env) {
  let url;
  try {
    url = new URL(request.headers.get('Origin'));
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  const host = url.hostname;
  return host === PAGES_HOST || host.endsWith(`.${PAGES_HOST}`) || (Boolean(env.SITE_HOST) && host === env.SITE_HOST);
}

async function verifyTurnstile(token, secret, ip) {
  if (!token) return false;
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    return (await r.json()).success === true;
  } catch (err) {
    console.error('contact: Turnstile verify failed', err);
    return false;
  }
}

function clean(v) {
  return String(v ?? '').replace(/[\r\n\t]+/g, ' ').trim();
}

function reply(status, data, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}
