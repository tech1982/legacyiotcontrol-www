// Legacy IoT Control: the access request example and the contact form.

// ---- example in the hero ----
const request = document.getElementById('request');
if (request) {
  const actions = request.querySelector('.request-actions');
  const result = request.querySelector('.request-result');
  const machine = document.getElementById('line4');
  const RESULTS = {
    approve: ['Approved. The technician is in, and your name is in the log.', 'In session', 'state busy'],
    refuse: ['Refused. Nobody got in, and the attempt is in the log.', 'Online', 'state on'],
  };
  const show = (text, state, cls) => {
    machine.textContent = state;
    machine.className = cls;
    actions.hidden = Boolean(text);
    result.hidden = !text;
    result.textContent = text;
  };
  actions.addEventListener('click', (e) => {
    const choice = RESULTS[e.target.dataset.decision];
    if (!choice) return;
    show(...choice);
    const again = document.createElement('button');
    again.type = 'button';
    again.textContent = 'Start over';
    again.addEventListener('click', () => {
      show('', 'Online', 'state on');
      actions.querySelector('button').focus();
    });
    result.append(' ', again);
  });
}

// ---- contact form ----
const form = document.getElementById('contactForm');
if (form) {
  const siteKey = document.querySelector('meta[name="turnstile-sitekey"]').content;
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type="submit"]');
  let widget = null;
  let loading = false;

  const say = (text, good) => {
    status.hidden = !text;
    status.textContent = text;
    status.className = `wide form-status ${good ? 'good' : 'bad'}`;
  };

  // The bot check comes from Cloudflare, so load it only when someone starts to write.
  const loadTurnstile = () => {
    if (loading || !siteKey) return;
    loading = true;
    window.onTurnstileReady = () => {
      widget = window.turnstile.render('#turnstile', { sitekey: siteKey });
    };
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileReady';
    s.onerror = () => { loading = false; say('The bot check did not load. Check your connection or ad blocker, then try again.'); };
    document.head.append(s);
  };
  form.addEventListener('focusin', loadTurnstile, { once: true });

  // Not set up yet: say so before anyone writes a message.
  if (!siteKey) {
    for (const el of form.elements) el.disabled = true;
    say('The contact form opens soon.', true);
  }

  const ERRORS = {
    missing_fields: 'Please fill in your name, e-mail and message.',
    invalid_fields: 'Please check the e-mail address.',
    captcha_failed: 'The bot check failed. Please try again.',
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let first = null;
    for (const el of form.querySelectorAll('[required]')) {
      const bad = !el.value.trim() || !el.checkValidity();
      el.setAttribute('aria-invalid', String(bad));
      if (bad && !first) first = el;
    }
    if (first) {
      first.focus();
      say(first.type === 'email' && first.value.trim() ? ERRORS.invalid_fields : ERRORS.missing_fields);
      return;
    }
    if (!siteKey) return;
    const turnstileToken = widget === null ? '' : window.turnstile.getResponse(widget);
    if (!turnstileToken) { loadTurnstile(); say('Please wait for the bot check to finish, then send again.'); return; }

    button.disabled = true;
    say('Sending...', true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), turnstileToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        form.reset();
        say('Thank you. Your message is on its way, and you will get an answer by e-mail.', true);
      } else {
        say(ERRORS[data.error] || 'The message was not sent. Please try again later.');
      }
    } catch {
      say('No connection. The message was not sent, please try again.');
    } finally {
      button.disabled = false;
      window.turnstile.reset(widget);
    }
  });
}
