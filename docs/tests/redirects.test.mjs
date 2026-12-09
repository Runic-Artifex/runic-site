// The Runic Artifex rename's redirects (D079.17): every page of the 0.24
// portal is still served, either as the same page or as a redirect page whose
// target is a page of this build.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import former from '../sources/redirects/former-urls.json' with { type: 'json' };
import formerPages from '../sources/redirects/pages-0.24.json' with { type: 'json' };
import { formerUrls } from '../scripts/sync-former-urls.mjs';

const buildDirectory = fileURLToPath(new URL('../build/', import.meta.url));
const file = (page) => join(buildDirectory, ...page.split('/'), 'index.html');
const refresh = /<meta http-equiv="refresh" content="0;url=([^"]+)">/;

function redirectTarget(page) {
  return refresh.exec(readFileSync(file(page), 'utf8'))?.[1];
}

test('former-urls.json maps the recorded 0.24 pages with the rename map', async () => {
  assert.deepEqual(await formerUrls(), former);
  assert.equal(formerPages.release, '0.24.0');
  assert.ok(formerPages.pages.length > 1000, 'the 0.24 page list is complete');
  assert.ok(former.redirects.length > 0);
});

test('every page of the 0.24 portal resolves to a page of this build', () => {
  const missing = [];
  const broken = [];
  for (const page of formerPages.pages) {
    if (!existsSync(file(page))) {
      missing.push(page);
      continue;
    }
    const target = redirectTarget(page);
    if (target === undefined) continue;
    if (!existsSync(file(target)) || redirectTarget(target) !== undefined)
      broken.push(`${page} -> ${target}`);
  }
  assert.deepEqual(missing, [], 'former pages without a page or redirect');
  assert.deepEqual(
    broken,
    [],
    'redirects to a missing page or another redirect',
  );
});

test('each moved page redirects to its renamed page, with a canonical link', async () => {
  const { redirects, fallbacks } = JSON.parse(
    await readFile(join(buildDirectory, 'redirects.json'), 'utf8'),
  );
  assert.equal(redirects.length, former.redirects.length);
  for (const { from, to } of redirects) {
    const html = readFileSync(file(from), 'utf8');
    assert.equal(redirectTarget(from), to, from);
    assert.ok(html.includes(`<link rel="canonical" href="${to}">`), from);
  }
  // Only a type that the renamed package no longer exports falls back to its
  // package's page; packages and products always have their renamed page.
  for (const { from, target } of fallbacks)
    assert.match(target, /^\/api\/[^/]+\/$/, `${from} fell back to ${target}`);
  assert.ok(
    fallbacks.length <= redirects.length / 20,
    `${fallbacks.length} of ${redirects.length} redirects fell back`,
  );
  // prettier-ignore
  const examples = [
    ['/api/Runic.Assets/', '/api/RunicArtifex.Assets/'], // rax-rename: keep
    ['/api/runic-artifex-vite-plugin-runic/', '/api/runic-artifex-vite-plugin-rax/'], // rax-rename: keep
    ['/products/runic-application/', '/products/application/'], // rax-rename: keep
    ['/products/runic-command-line/', '/products/command-line/'], // rax-rename: keep
  ];
  for (const [from, to] of examples) assert.equal(redirectTarget(from), to);
});
