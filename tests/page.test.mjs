import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('../site/js/main.js', import.meta.url), 'utf8');

test('no element id hides window.turnstile', () => assert.doesNotMatch(html, /id="turnstile"/));

test('the bot check container named in the script exists on the page', () => {
  const id = js.match(/turnstile\.render\('#([\w-]+)'/)[1];
  assert.ok(html.includes(`id="${id}"`), id);
});

test('the form has a site key, so it is switched on', () => {
  assert.match(html, /name="turnstile-sitekey" content="0x[\w-]+"/);
});
