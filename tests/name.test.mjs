import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const pages = readdirSync(new URL('site/', root)).filter((f) => f.endsWith('.html')).map((f) => `site/${f}`);

test('one product name everywhere: UniVNC Guard', () => {
  for (const f of [...pages, 'site/js/main.js', 'functions/api/contact.js']) {
    const text = readFileSync(new URL(f, root), 'utf8');
    assert.match(text, /UniVNC Guard/, f);
    assert.doesNotMatch(text, /Legacy IoT Control/, f);
  }
});
