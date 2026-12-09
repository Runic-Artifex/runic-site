// The rename guide (/rename/): its tables are generated from the public rows of
// the rename map, and the page shows every one of them.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import tables from '../sources/rename/tables.json' with { type: 'json' };
import source from '../sources/rename/source.json' with { type: 'json' };
import {
  parseCsv,
  paths,
  publicRows,
  renameTables,
} from '../scripts/sync-rename-map.mjs';

const page = fileURLToPath(
  new URL('../build/rename/index.html', import.meta.url),
);
const decode = (html) =>
  html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');

test('the tables are generated from the committed public rows of the map', async () => {
  const rows = parseCsv(await readFile(paths.csv, 'utf8'));
  assert.equal(rows.length, source.publicRows);
  assert.ok(source.rows > rows.length);
  assert.match(source.sha256, /^[0-9a-f]{64}$/);
  // The committed rows are already the public selection.
  assert.deepEqual(publicRows(rows), rows);
  assert.deepEqual(renameTables(rows), tables);
});

test('the tables cover the names a project meets', () => {
  for (const [name, minimum] of [
    ['packages', 50],
    ['npm', 2],
    ['tools', 4],
    ['templates', 2],
    ['files', 4],
    ['repositories', 6],
    ['msbuild', 50],
    ['environment', 50],
    ['diagnosticPrefixes', 20],
    ['diagnostics', 400],
    ['types', 100],
  ])
    assert.ok(
      tables[name].length >= minimum,
      `${name}: ${tables[name].length}`,
    );
  for (const row of tables.packages)
    assert.match(row.new, /^RunicArtifex\./, row.old);
  for (const row of tables.diagnosticPrefixes) assert.match(row.new, /^RAX/);
  for (const row of tables.environment)
    assert.ok(row.new === '' || row.new.startsWith('RAX_'), row.old);
});

test('the page renders every table row and links the migrate guides at v0.25.0', async () => {
  const html = decode(await readFile(page, 'utf8'));
  for (const name of [
    'packages',
    'npm',
    'tools',
    'templates',
    'files',
    'diagnosticPrefixes',
    'diagnostics',
    'msbuild',
    'environment',
    'types',
    'repositories',
  ])
    for (const row of tables[name]) {
      if (row.old)
        assert.ok(html.includes(`>${row.old}</code>`), `${name}: ${row.old}`);
      if (row.new)
        assert.ok(html.includes(`>${row.new}</code>`), `${name}: ${row.new}`);
    }
  assert.ok(
    html.includes(
      'https://github.com/Runic-Artifex/sdk/blob/v0.25.0/tools/RunicArtifex.Tool/README.md#migrate-a-project-to-the-runic-artifex-names',
    ),
  );
  assert.ok(
    html.includes(
      'https://github.com/Runic-Artifex/sdk/blob/v0.25.0/docs/migration-1.0.md#from-024-to-025',
    ),
  );
  assert.ok(html.includes('NU1605'));
});
