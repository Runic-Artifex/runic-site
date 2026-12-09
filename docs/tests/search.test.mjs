import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import test from 'node:test';

import {
  SiteSearch,
  searchTerms,
  termShardKey,
} from '../src/lib/search-core.ts';

const buildDirectory = new URL('../build/', import.meta.url);
const read = (path) => readFileSync(new URL(path, buildDirectory));
const index = JSON.parse(read('search-index.json').toString('utf8'));

/** A search over the build that records each file it loads. */
function siteSearch() {
  const loaded = new Set();
  const search = new SiteSearch(async (path) => {
    loaded.add(path);
    return JSON.parse(read(path).toString('utf8'));
  });
  return { search, loaded };
}

/** The bytes a browser downloads for these files, raw and gzipped. */
function transfer(paths) {
  let raw = 0;
  let gzip = 0;
  for (const path of paths) {
    const bytes = read(path);
    raw += bytes.length;
    gzip += gzipSync(bytes).length;
  }
  return { raw, gzip };
}

// The previous search, which loaded every text at once, as the reference.
const entries = index.entries.map((entry, id) => ({
  ...entry,
  x:
    entry.x ??
    JSON.parse(read(`search-index/text/${id}.json`).toString('utf8')),
}));

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function wordStart(haystack, term) {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(term)}`, 'u').test(
    haystack,
  );
}

function fullTextSearch(query) {
  const terms = searchTerms(query);
  const phrase = query.trim().toLowerCase();
  const results = [];
  for (const entry of entries) {
    const title = entry.t.toLowerCase();
    const section = (entry.s ?? '').toLowerCase();
    const text = entry.x.toLowerCase();
    const path = entry.u
      .split('#')[0]
      .toLowerCase()
      .replace(/[/_-]+/g, ' ');
    let score = 0;
    let matched = true;
    for (const term of terms) {
      const inTitle = title.includes(term);
      const inSection = section.includes(term);
      const inText = text.includes(term);
      const inPath = wordStart(path, term);
      if (!inTitle && !inSection && !inText && !inPath) {
        matched = false;
        break;
      }
      if (inTitle) score += wordStart(title, term) ? 12 : 6;
      if (inSection) score += wordStart(section, term) ? 8 : 4;
      if (inText) score += wordStart(text, term) ? 2 : 1;
      if (inPath) score += 5;
    }
    if (!matched) continue;
    if (terms.length > 1 && text.includes(phrase)) score += 4;
    if (terms.length > 1 && `${title} ${section} ${path}`.includes(phrase))
      score += 10;
    if (!entry.s) score += 1;
    results.push({ u: entry.u, score });
  }
  return results.sort((a, b) => b.score - a.score || a.u.localeCompare(b.u));
}

// Representative queries: guides, API types, a product and a sample page,
// with the top results they returned before the index was split.
const queries = {
  'host selection': [
    '/guides/desktop/host-selection/',
    '/guides/desktop/host-selection/#presentation-server',
  ],
  'getting started': ['/guides/application/getting-started/'],
  RaxNavigator: [
    '/api/RunicArtifex.Navigation/RunicArtifex.Navigation.RaxNavigatorOptions/',
    '/api/RunicArtifex.Navigation/RunicArtifex.Navigation.RaxNavigator/',
  ],
  ReactiveLeaveConfirmation: [
    '/api/RunicArtifex.Navigation.ReactiveUI.Reactive/RunicArtifex.Navigation.ReactiveUI.Reactive.ReactiveLeaveConfirmation/',
    '/api/RunicArtifex.Navigation.ReactiveUI/RunicArtifex.Navigation.ReactiveUI.ReactiveLeaveConfirmation/',
    '/guides/application/glossary/#navigation',
  ],
  IRaxWindowService: [
    '/api/RunicArtifex.Application.Views/RunicArtifex.Application.Views.IRaxWindowService/',
    '/guides/application/samples/cross-window/',
    '/api/RunicArtifex.Application.Views/RunicArtifex.Application.Views.IRaxWindowParameter-1/',
  ],
  DynamicData: ['/guides/application/guides/dynamicdata/'],
  MessageFormat: [
    '/products/translations-editor/',
    '/products/translations/',
    '/guides/translations/#message-files',
  ],
  'sleep inhibition': ['/guides/desktop/inhibition/'],
  'leave guard': [
    '/api/RunicArtifex.Navigation/RunicArtifex.Navigation.LeaveConfirmation/',
    '/guides/application/guides/pages-and-navigation/#guard-against-leaving',
  ],
  'wpf migration': [
    '/guides/application/migrations/wpf-hybrid/#single-one-wpf-project',
  ],
  'reactiveui command': [
    '/guides/application/reference/reactiveui/#typed-command-operations',
  ],
};

// Each search loads the index, its terms' shards and the texts it shows. The budget
// grew from 400 KiB raw and 104 KiB gzipped with the 1.0 Desktop guides (crash
// reporting, right-to-left, accessibility), and from 432 KiB raw and 112 KiB
// gzipped with the 0.11.0 API types and guides, from 132 KiB gzipped with
// the 0.12.0 API types and guides, and from 496 KiB raw and 136 KiB gzipped
// with the 0.13.0 API types and guides (Views protocol 4, spell checking),
// from 528 KiB raw and 144 KiB gzipped with the 0.14.0 API types and guides
// (fields, forms and frontend testing), and from 152 KiB gzipped with the
// 0.15.0 API types and guides (presentation server, scoped commands, queued
// navigation), which need about 575 KiB raw and 155 KiB gzipped, and from
// 576 KiB raw and 160 KiB gzipped with the 0.16.0 API types and guides
// (about 400 new types: view requests, windows, forms, query collections,
// blobs, document tabs and navigation paths), which need about 684 KiB raw
// and 177 KiB gzipped, and from 720 KiB raw and 184 KiB gzipped with the
// 0.17.0 API types and guides (the application's language, Runic's own text,
// appearance, shared clients and hosted applications), which need about
// 725 KiB raw and 184 KiB gzipped, and from 192 KiB gzipped with the 0.19.0
// API types and guides (side panel, close drain, window placement and the
// hosted region appearance), which need about 193 KiB gzipped, and from
// 768 KiB raw with the 0.20.0 debugging and tracing guides (IDE debugging,
// the browser's developer tools per engine, the dock, Runic Inspect and OTLP
// traces) and the 0.20.0 additions to the getting-started, languages and
// hosted-region guides, which need about 775 KiB raw and 195 KiB gzipped,
// and from 800 KiB raw and 200 KiB gzipped with the 0.21.0 guides (JavaScript
// debuggers on Linux and in Chrome, WebView2's DevTools window and extensions,
// the Runic DevTools extension, framework DevTools, custom object formatters,
// the development server's access rules and the 0.21 renames), which need
// about 798 KiB raw and 203 KiB gzipped before the 0.21.0 API types; the 0.20.0
// API types had left under 1 KiB of the gzip budget. It grew from 832 KiB raw
// and 212 KiB gzipped with the 0.22.0 guides (Runic DevKit for Visual Studio,
// CS-WebUI pages in a JavaScript debugger, publish modes and their sizes, the
// smallest executable, development-only views and Translations 0.14), which
// need about 827 KiB raw and 213 KiB gzipped with the 0.22.0 API types, and
// from 864 KiB raw and 224 KiB gzipped with the 0.24.0 API types (the Views
// codegen entry, command handles, interaction controllers and field members)
// and guides, which need about 875 KiB raw and 225 KiB gzipped.
// 944 KiB raw and 240 KiB gzipped since the 0.25.0 API types, whose RunicArtifex
// names need about 906 KiB raw and 230 KiB gzipped.
const budget = { raw: 944 * 1024, gzip: 240 * 1024 };

test('representative queries keep their top results within the budget', async () => {
  for (const [query, top] of Object.entries(queries)) {
    const { search, loaded } = siteSearch();
    const { total, results } = await search.search(query);
    assert.deepEqual(
      results.slice(0, top.length).map((result) => result.entry.u),
      top,
      query,
    );
    const reference = fullTextSearch(query);
    assert.equal(total, reference.length, query);
    assert.deepEqual(
      results.map((result) => ({ u: result.entry.u, score: result.score })),
      reference.slice(0, 20),
      query,
    );
    const size = transfer(loaded);
    assert.ok(size.raw <= budget.raw, `${query}: ${size.raw} bytes`);
    assert.ok(size.gzip <= budget.gzip, `${query}: ${size.gzip} gzipped`);
  }
});

test('any search of up to three terms fits the budget', () => {
  // The index, the three largest term shards and the 20 longest texts.
  const largest = (directory, count) =>
    readdirSync(new URL(directory, buildDirectory))
      .filter((file) => file.endsWith('.json'))
      .map((file) => `${directory}${file}`)
      .sort((a, b) => read(b).length - read(a).length)
      .slice(0, count);
  const size = transfer([
    'search-index.json',
    ...largest('search-index/terms/', 3),
    ...largest('search-index/text/', 20),
  ]);
  assert.ok(size.raw <= budget.raw, `${size.raw} bytes`);
  assert.ok(size.gzip <= budget.gzip, `${size.gzip} gzipped`);
});

test('search finds words inside identifiers and marks excerpts', async () => {
  const { search, loaded } = siteSearch();
  const [first] = (await search.search('host selection')).results;
  assert.equal(first.entry.u, '/guides/desktop/host-selection/');
  // `Navigator` is part of RaxNavigator in guide text.
  assert.ok(
    (await search.search('navigator')).results.some((result) =>
      result.entry.u.startsWith('/guides/'),
    ),
  );
  assert.ok(
    (await search.search('DynamicData')).results.some((result) =>
      result.entry.u.startsWith('/guides/application/guides/dynamicdata/'),
    ),
  );
  assert.deepEqual(await search.search('zzzz-not-a-word'), {
    total: 0,
    results: [],
  });
  assert.deepEqual(await search.search('   '), { total: 0, results: [] });
  assert.deepEqual(searchTerms('RunicArtifex.Assets  <VERSION> c#'), [
    'runicartifex.assets',
    'version',
    'c#',
  ]);
  const [result] = (await search.search('MessageFormat')).results;
  assert.ok(
    result.excerpt.some(
      (part) => part.match && /messageformat/i.test(part.text),
    ),
  );
  // Typing a longer word reuses the shard of its first three characters.
  const shards = () => [...loaded].filter((path) => path.includes('/terms/'));
  await search.search('inhib');
  const before = shards().length;
  await search.search('inhibition');
  assert.equal(shards().length, before);
  assert.equal(termShardKey('i'), null);
});

test('one-character terms match titles, headings and paths only', async () => {
  const { search } = siteSearch();
  const { total } = await search.search('x');
  const path = (entry) =>
    entry.u
      .split('#')[0]
      .toLowerCase()
      .replace(/[/_-]+/g, ' ');
  assert.equal(
    total,
    index.entries.filter(
      (entry) =>
        `${entry.t} ${entry.s ?? ''}`.toLowerCase().includes('x') ||
        wordStart(path(entry), 'x'),
    ).length,
  );
});
