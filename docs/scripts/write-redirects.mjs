#!/usr/bin/env bun
// Writes a redirect page into the static build for every page address that the
// Runic Artifex rename moved (D079.17; sources/redirects/former-urls.json from
// sync-former-urls.mjs). Runs after `vite build`: the static host serves
// <path>/index.html and has no server-side redirect rules, so each former
// address gets a small page with a meta refresh and a canonical link, as the
// legacy /products/runic-toolkit/ page does.
//
// A target the build doesn't have (a type that 0.25 no longer exports) falls
// back to its package's page, then to the reference's index; the list of
// fallbacks is written to build/redirects.json beside the redirects.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const docsRoot = fileURLToPath(new URL('../', import.meta.url));
const build = path.resolve(
  docsRoot,
  process.env.RAX_DOCS_BUILD_OUTPUT ?? 'build',
);
const { redirects } = JSON.parse(
  await readFile(
    path.join(docsRoot, 'sources/redirects/former-urls.json'),
    'utf8',
  ),
);

const page = (url) => path.join(build, ...url.split('/'), 'index.html');
const escape = (s) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );

export function redirectHtml(to) {
  const href = escape(to);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved · Runic Artifex</title>
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0;url=${href}">
<link rel="canonical" href="${href}">
</head>
<body>
<p>This page moved with the Runic Artifex rename: <a href="${href}">${href}</a>. See <a href="/rename/">the rename guide</a>.</p>
</body>
</html>
`;
}

function resolveTarget(to) {
  for (let candidate = to; ;) {
    if (existsSync(page(candidate))) return candidate;
    const parent = candidate.replace(/[^/]+\/$/, '');
    if (parent === candidate || parent === '/') return undefined;
    candidate = parent;
  }
}

assert.ok(existsSync(page('/')), `${build} has no build to add redirects to`);
const written = [];
const fallbacks = [];
for (const { from, to } of redirects) {
  assert.ok(
    !existsSync(page(from)),
    `${from} is still a page of this build; drop it from former-urls.json`,
  );
  const target = resolveTarget(to);
  assert.ok(target, `${from}: neither ${to} nor a parent page exists`);
  if (target !== to) fallbacks.push({ from, to, target });
  await mkdir(path.dirname(page(from)), { recursive: true });
  await writeFile(page(from), redirectHtml(target));
  written.push({ from, to: target });
}
await writeFile(
  path.join(build, 'redirects.json'),
  `${JSON.stringify({ redirects: written, fallbacks }, null, 1)}\n`,
);
console.log(
  `Wrote ${written.length} redirect pages (${fallbacks.length} to a parent page).`,
);
