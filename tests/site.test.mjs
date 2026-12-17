/**
 * Checks on the built site in dist/ (run `npm run build` first, or `npm run check` for both).
 * They test what's deployed: every page's HTML and the headers file Cloudflare serves.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const PORTAL = 'https://portal.madcreative.online/';
/** The customer portal's copy, when the madcreative-platform repo is checked out beside this one. */
const PLATFORM_CONFIG = new URL('../../madcreative-platform/packages/shared/site-config.json', import.meta.url).pathname;

assert.ok(existsSync(join(DIST, 'index.html')), 'dist/ is missing: run `npm run build` first');

const pages = (dir = DIST) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? pages(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );
const clientLogins = (html) => [...html.matchAll(/<a\b([^>]*)>Client login<\/a>/g)].map((m) => m[1]);
const attr = (attrs, name) => attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];

/** The headers Cloudflare sets for one path rule in _headers. */
function headersFor(rule) {
  const lines = readFileSync(join(DIST, '_headers'), 'utf8').split('\n');
  const at = lines.indexOf(rule);
  assert.notEqual(at, -1, `_headers has no ${rule} rule`);
  const out = {};
  for (const line of lines.slice(at + 1)) {
    if (!/^\s+\S/.test(line)) break;
    const [name, ...value] = line.trim().split(':');
    out[name.toLowerCase()] = value.join(':').trim();
  }
  return out;
}

test('every page has a working Client login link to the portal (P1-11)', () => {
  // 404.html is a standalone page from public/ with no site header.
  const all = pages().filter((f) => relative(DIST, f) !== '404.html');
  assert.ok(all.length > 30, `expected every page to be prerendered, found ${all.length}`);
  for (const file of all) {
    const links = clientLogins(readFileSync(file, 'utf8'));
    const name = relative(DIST, file);
    // One in the desktop header, one in the phone menu.
    assert.equal(links.length, 2, `${name}: expected 2 Client login links, found ${links.length}`);
    for (const a of links) {
      assert.equal(attr(a, 'href'), PORTAL, `${name}: Client login should go to ${PORTAL}`);
      assert.equal(attr(a, 'aria-disabled'), undefined, `${name}: Client login is still disabled`);
    }
  }
});

test('the portal may read /site-config.json: its CORS origin is the Client login origin', () => {
  const h = headersFor('/site-config.json');
  assert.equal(h['access-control-allow-origin'], new URL(PORTAL).origin);
  assert.match(h['cache-control'], /max-age=300/);
});

test('site-config.json is served and matches the portal’s copy', (t) => {
  const served = JSON.parse(readFileSync(join(DIST, 'site-config.json'), 'utf8'));
  assert.ok(served.brand?.email, 'site-config.json has no brand email');
  if (!existsSync(PLATFORM_CONFIG)) return t.skip('madcreative-platform is not checked out beside this repo');
  assert.deepEqual(served, JSON.parse(readFileSync(PLATFORM_CONFIG, 'utf8')), 'prices and policies differ between the site and the portal');
});

test('test addresses stay out of search results', () => {
  for (const rule of ['https://madcreative.online/*', 'https://www.madcreative.online/*', 'https://:worker.:account.workers.dev/*'])
    assert.equal(headersFor(rule)['x-robots-tag'], 'noindex, nofollow', rule);
});
