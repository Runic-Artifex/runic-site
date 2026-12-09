#!/usr/bin/env bun
// Refreshes the inputs of the rename guide (/rename/) and of the former-URL
// redirects from the Runic Artifex rename map (D079), the CSV that the rename
// script and `rax migrate` use:
//
//   bun docs/scripts/sync-rename-map.mjs <rax-map.csv>   copy the public rows, write the tables
//   bun docs/scripts/sync-rename-map.mjs --check         the tables match the committed rows
//
// It keeps only the rows a user can meet (packages, tools, templates, public
// types, MSBuild names, environment variables, diagnostic codes, files and
// repositories) in docs/sources/rename/rax-map.csv, records the full map's
// digest in source.json, and writes docs/sources/rename/tables.json, which the
// /rename/ page renders. docs/sources/ is outside the rename script's reach, so
// the former names stay as they are. Lines that name a former spelling
// themselves carry the `rax-rename: keep` marker for the same reason.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../sources/rename/', import.meta.url));
export const paths = {
  csv: `${root}rax-map.csv`,
  source: `${root}source.json`,
  tables: `${root}tables.json`,
};

/** RFC 4180 rows: quoted fields may hold commas, quotes and newlines. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field || row.length) rows.push([...row, field]);
  const [header, ...body] = rows.filter((r) => r.length > 1 || r[0]);
  return body.map((r) =>
    Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])),
  );
}

const csvField = (value) =>
  /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
export const columns = [
  'category',
  'kind',
  'rule',
  'old',
  'new',
  'repos',
  'msbuild',
  'reason',
];
export function formatCsv(rows) {
  return [columns, ...rows.map((r) => columns.map((c) => r[c] ?? ''))]
    .map((r) => r.map(csvField).join(','))
    .join('\n')
    .concat('\n');
}

// Single names that the tables show beside the categories below: the npm
// plugins, the template short names, the Translations tool's command, the
// project file and the catalog format.
// prettier-ignore
const namedRows = new Set(['vite-plugin-runic', 'vite-plugin-runic-translations', 'runic-app', 'runic-view', 'runic-translations', 'runic.json', 'rmf2', 'RMF2']); // rax-rename: keep
// prettier-ignore
const formerToolIds = new Set(['dotnet-runic', 'dotnet-runic-translations']); // rax-rename: keep
// prettier-ignore
const plainVariable = /^RUNIC_[A-Z0-9_]+$/; // rax-rename: keep

/** The rows of the full map that the site uses. */
export function publicRows(rows) {
  return rows.filter((r) => {
    switch (r.category) {
      case 'package':
        return r.old !== r.new;
      case 'tool':
        return formerToolIds.has(r.old) && r.rule.startsWith('tool-id-');
      case 'repository':
        return /^[a-z-]+$/.test(r.old);
      case 'diagnostic':
        return r.kind === 'diagnostic-id';
      case 'environment':
        return (
          plainVariable.test(r.old) ||
          r.kind === 'env-removed' ||
          r.kind === 'env-new'
        );
      case 'identifier':
        // Private MSBuild names (`_Name`) are internal to the packages' targets.
        return (
          r.kind === 'public-api' ||
          (r.kind === 'msbuild-public' && !r.old.startsWith('_'))
        );
      case 'kebab':
      case 'other':
      case 'format':
        return namedRows.has(r.old);
      default:
        return false;
    }
  });
}

// prettier-ignore
const repositoryProduct = new Map([
  ['runic-sdk', 'SDK'], // rax-rename: keep
  ['runic-translations-sdk', 'Translations'], // rax-rename: keep
  ['runic-cli-sdk', 'Command Line'], // rax-rename: keep
  ['runic-editors', 'DevKit'], // rax-rename: keep
]);
const product = (repos) =>
  repos
    .split(',')
    .map((r) => repositoryProduct.get(r))
    .find(Boolean) ?? '';
const byOld = (a, b) => a.old.localeCompare(b.old);
const pair = (r) => ({ old: r.old, new: r.new });

// What a project still spells by hand, which the map holds as patterns rather
// than as single names (rax-map.json's rules tool-invoke-core,
// tool-command-core, dotdir, dir-runic-artifex and mf2-namespace).
// prettier-ignore
const patternRows = [
  { old: 'dotnet runic', new: 'dotnet rax', note: 'the core tool from a tool manifest' }, // rax-rename: keep
  { old: 'dotnet-runic', new: 'rax', note: 'the core tool installed globally (its command)' }, // rax-rename: keep
  { old: 'dotnet runic-translations', new: 'dotnet rax-translations', note: 'or rax translations through the core tool' }, // rax-rename: keep
  { old: 'dnx Runic.Create', new: 'dnx RunicArtifex.Create', note: 'the project creator' }, // rax-rename: keep
];
// prettier-ignore
const fileRows = [
  { old: '.rmf2', new: '.ramf2', note: 'catalog files' }, // rax-rename: keep
  { old: 'runic:', new: 'rax:', note: 'the MessageFormat 2 markup and function namespace' }, // rax-rename: keep
  { old: '.runic/', new: '.rax/', note: 'project folders' }, // rax-rename: keep
  { old: '.runic-artifex', new: '.rax', note: 'the per-user folder' }, // rax-rename: keep
];
// prettier-ignore
const npmNames = ['vite-plugin-runic', 'vite-plugin-runic-translations']; // rax-rename: keep
// prettier-ignore
const templateNames = ['runic-app', 'runic-view']; // rax-rename: keep
// prettier-ignore
const fileNames = ['runic.json', 'RMF2', 'runic-translations']; // rax-rename: keep

/** The guide's tables, from the public rows. */
export function renameTables(rows) {
  const of = (pred) => rows.filter(pred).sort(byOld);
  const named = (old) =>
    rows.find((r) => r.old === old && namedRows.has(r.old));
  const diagnostics = of((r) => r.category === 'diagnostic').map(pair);
  const prefixes = new Map();
  for (const d of diagnostics) {
    const key = `${d.old.replace(/\d+$/, '')}\0${d.new.replace(/\d+$/, '')}`;
    prefixes.set(key, (prefixes.get(key) ?? 0) + 1);
  }
  return {
    packages: of((r) => r.category === 'package').map((r) => ({
      ...pair(r),
      product: product(r.repos),
    })),
    npm: npmNames
      .map(named)
      .filter(Boolean)
      .map((r) => ({
        old: `@runic-artifex/${r.old}`,
        new: `@runic-artifex/${r.new}`,
      })),
    tools: [
      ...of((r) => r.category === 'tool').map((r) => ({
        ...pair(r),
        note: 'tool package',
      })),
      ...patternRows,
    ],
    templates: templateNames
      .map(named)
      .filter(Boolean)
      .map((r) => ({ ...pair(r), note: 'dotnet new short name' })),
    files: [...fileNames.map(named).filter(Boolean).map(pair), ...fileRows],
    repositories: of((r) => r.category === 'repository').map(pair),
    msbuild: of((r) => r.kind === 'msbuild-public').map((r) => ({
      ...pair(r),
      kind: r.msbuild || 'property',
    })),
    environment: of((r) => r.category === 'environment').map((r) => ({
      ...pair(r),
      note:
        r.kind === 'env-removed'
          ? 'removed'
          : r.kind === 'env-new'
            ? 'new'
            : '',
    })),
    diagnosticPrefixes: [...prefixes]
      .map(([key, count]) => {
        const [old, renamed] = key.split('\0');
        return { old, new: renamed, count };
      })
      .sort(byOld),
    diagnostics,
    types: of((r) => r.kind === 'public-api').map(pair),
  };
}

const json = (value) => `${JSON.stringify(value, null, 1)}\n`;

if (import.meta.main) {
  const [arg, ...extra] = process.argv.slice(2);
  assert(
    arg && !extra.length,
    'Usage: bun docs/scripts/sync-rename-map.mjs <rax-map.csv> | --check',
  );
  if (arg === '--check') {
    const rows = parseCsv(await readFile(paths.csv, 'utf8'));
    assert.equal(
      await readFile(paths.tables, 'utf8'),
      json(renameTables(rows)),
      'tables.json is stale: run sync-rename-map.mjs',
    );
    console.log('The rename tables match docs/sources/rename/rax-map.csv.');
  } else {
    const text = await readFile(arg, 'utf8');
    const all = parseCsv(text);
    const rows = publicRows(all);
    await mkdir(root, { recursive: true });
    await writeFile(paths.csv, formatCsv(rows));
    await writeFile(
      paths.source,
      json({
        map: 'local-planning design/w319-1.0-scope/rename-0.25/mapping/rax-map.csv',
        sha256: createHash('sha256').update(text).digest('hex'),
        rows: all.length,
        publicRows: rows.length,
      }),
    );
    await writeFile(paths.tables, json(renameTables(rows)));
    console.log(
      `Kept ${rows.length} of ${all.length} rename rows; wrote the tables.`,
    );
  }
}
