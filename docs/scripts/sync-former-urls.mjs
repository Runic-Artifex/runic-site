#!/usr/bin/env bun
// The redirects of the Runic Artifex rename (D079.17): every page address of
// the 0.24 portal that the rename moves, with its new address.
//
//   bun docs/scripts/sync-former-urls.mjs --pages <0.24 docs build>   record the 0.24 pages, then map them
//   bun docs/scripts/sync-former-urls.mjs                             map the recorded pages again
//   bun docs/scripts/sync-former-urls.mjs --check                     former-urls.json is current
//
// docs/sources/redirects/pages-0.24.json lists every page of the last portal
// build before the rename (recorded once, from a build of that commit).
// former-urls.json maps the ones that move: the API pages of a renamed
// package or type (`/api/<former ID>/` to `/api/RunicArtifex.<name>/`) and
// the product pages, whose slugs drop the prefix (D080.7). The names come from
// the public rows of the rename map (docs/sources/rename/rax-map.csv, see
// sync-rename-map.mjs). scripts/write-redirects.mjs writes a redirect page for
// each after the build and falls back to the package's page for a type that
// 0.25 no longer has.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from './sync-rename-map.mjs';

const docsRoot = fileURLToPath(new URL('../', import.meta.url));
const root = path.join(docsRoot, 'sources/redirects');
export const paths = {
  pages: path.join(root, 'pages-0.24.json'),
  redirects: path.join(root, 'former-urls.json'),
  csv: path.join(docsRoot, 'sources/rename/rax-map.csv'),
  productRoutes: path.join(docsRoot, 'src/routes/products'),
};

/** The page addresses of a static build: one per index.html. */
export async function buildPages(build) {
  const files = await readdir(build, { recursive: true });
  return files
    .filter((f) => f === 'index.html' || f.endsWith(`${path.sep}index.html`))
    .map((f) =>
      `/${path.dirname(f).split(path.sep).join('/')}/`.replace('/./', '/'),
    )
    .sort();
}

/** Renames a page address with the map's names, or returns it unchanged. */
export function formerUrlMapper(rows, staticProducts) {
  const packages = new Map(
    rows.filter((r) => r.category === 'package').map((r) => [r.old, r.new]),
  );
  const identifiers = new Map(
    rows.filter((r) => r.kind === 'public-api').map((r) => [r.old, r.new]),
  );
  // npm packages keep the @runic-artifex scope; only the plugins' names change.
  const npm = new Map(
    rows
      .filter((r) => r.old.startsWith('vite-plugin-'))
      .map((r) => [`runic-artifex-${r.old}`, `runic-artifex-${r.new}`]),
  );
  // A type or export with the former prefix takes `Rax` (D079.23), also inside
  // a camelCase name (`createRaxInstance`), a constant (`RAX_INSTANCE`) and the
  // Vite plugin's function (`rax()`).
  // prettier-ignore
  const segment = (name) =>
    identifiers.get(name) ?? name.replace(/Runic(?=[A-Z])/g, 'Rax').replace(/^runic(?=[A-Z])/, 'rax').replace(/^RUNIC_/, 'RAX_').replace(/^runic$/, 'rax'); // rax-rename: keep
  const packageSlug = (slug) => packages.get(slug) ?? npm.get(slug) ?? slug;
  const typeSlug = (slug) => {
    const [, base, suffix = ''] = /^(.*?)(-\d+)?$/.exec(slug);
    const parts = base.split('.');
    for (let k = parts.length - 1; k > 0; k--) {
      const ns = parts.slice(0, k).join('.');
      if (packages.has(ns))
        return (
          [packages.get(ns), ...parts.slice(k).map(segment)].join('.') + suffix
        );
    }
    // prettier-ignore
    if (parts[0] === 'Runic' && parts.length > 1) // rax-rename: keep
      return ['RunicArtifex', ...parts.slice(1).map(segment)].join('.') + suffix;
    return parts.map(segment).join('.') + suffix;
  };
  return (page) => {
    const api = /^\/api\/([^/]+)\/(?:([^/]+)\/)?$/.exec(page);
    if (api) {
      const pkg = packageSlug(api[1]);
      return api[2] ? `/api/${pkg}/${typeSlug(api[2])}/` : `/api/${pkg}/`;
    }
    // prettier-ignore
    const product = /^\/products\/runic-([^/]+)\/$/.exec(page); // rax-rename: keep
    // prettier-ignore
    if (product && !staticProducts.has(`runic-${product[1]}`)) // rax-rename: keep
      return `/products/${product[1]}/`;
    return page;
  };
}

export async function formerUrls() {
  const { release, pages } = JSON.parse(await readFile(paths.pages, 'utf8'));
  const rows = parseCsv(await readFile(paths.csv, 'utf8'));
  // A product page that stays at its address as its own route (such as the
  // legacy toolkit page) keeps it.
  const staticProducts = new Set(
    (await readdir(paths.productRoutes, { withFileTypes: true }))
      .filter((e) => e.isDirectory() && !e.name.startsWith('['))
      .map((e) => e.name),
  );
  const map = formerUrlMapper(rows, staticProducts);
  const redirects = pages
    .map((from) => ({ from, to: map(from) }))
    .filter(({ from, to }) => from !== to);
  return { release, redirects };
}

const json = (value) => `${JSON.stringify(value, null, 1)}\n`;

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args[0] === '--pages') {
    assert(
      args[1] && existsSync(path.join(args[1], 'index.html')),
      'Usage: --pages <docs build>',
    );
    await mkdir(root, { recursive: true });
    await writeFile(
      paths.pages,
      json({ release: '0.24.0', pages: await buildPages(args[1]) }),
    );
  } else
    assert(
      !args.length || args[0] === '--check',
      'Usage: [--pages <docs build> | --check]',
    );
  const expected = json(await formerUrls());
  if (args[0] === '--check') {
    assert.equal(
      await readFile(paths.redirects, 'utf8'),
      expected,
      'former-urls.json is stale: run sync-former-urls.mjs',
    );
    console.log('former-urls.json matches the 0.24 pages and the rename map.');
  } else {
    await writeFile(paths.redirects, expected);
    const { redirects } = JSON.parse(expected);
    console.log(`Mapped ${redirects.length} former page addresses.`);
  }
}
