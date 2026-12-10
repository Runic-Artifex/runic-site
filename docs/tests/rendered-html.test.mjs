import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import test from 'node:test';

import activeSdkRelease from '../src/lib/active-sdk-release.json' with { type: 'json' };
import support from '../sources/sdk/eng/support.json' with { type: 'json' };
import {
  createReleaseDocs,
  packageInstallCommand,
} from '../src/lib/release-docs-core.ts';

const buildDirectory = fileURLToPath(new URL('../build/', import.meta.url));
const releaseDocs = createReleaseDocs(activeSdkRelease);

const primaryRoutes = [
  '/',
  '/getting-started',
  '/create',
  '/products',
  '/architecture',
  '/packages',
  '/releases',
  '/support',
  '/support/policy',
  '/readiness',
  '/products/application',
  '/products/desktop',
  '/views',
  '/products/assets',
  '/products/translations',
  '/products/translations-editor',
  '/products/command-line',
  '/products/cs-webui',
  '/products/flow',
  '/guides',
  '/guides/application/tutorial',
  '/search',
];

function render(path = '/') {
  const relativePath =
    path === '/' ? 'index.html' : `${path.slice(1)}/index.html`;
  return readFile(join(buildDirectory, relativePath), 'utf8');
}

function readMeta(html, attribute, name) {
  const matchingTags = [...html.matchAll(/<meta\b[^>]*>/g)]
    .map((match) => match[0])
    .filter((tag) => tag.includes(`${attribute}="${name}"`));
  assert.equal(matchingTags.length, 1, `expected one ${name} meta tag`);
  const content = matchingTags[0].match(/\bcontent="([^"]*)"/)?.[1];
  assert.ok(content, `expected content for ${name}`);
  return content;
}

function stripMarkup(value) {
  return value
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

test('renders the documentation home with complete metadata and branding', async () => {
  const html = await render();
  assert.match(html, /^<!doctype html>\s*<html lang="en">/);
  assert.match(html, /name="color-scheme" content="light dark"/);
  assert.match(html, /<h1>[^<]+<\/h1>/);
  assert.match(html, /<title>[^<]+Runic Artifex<\/title>/);
  assert.match(
    html,
    /<a class="brand" href="\.\/" aria-label="Runic Artifex documentation home">[\s\S]*?data-mark="wordmark"[\s\S]*?class="lockup__descriptor[^"]*">Documentation<\/span>/,
  );
  assert.match(
    html,
    /property="og:image" content="https:\/\/docs\.runic-artifex\.eu\/og\.png"/,
  );
  assert.match(
    html,
    /rel="canonical" href="https:\/\/docs\.runic-artifex\.eu\/"/,
  );
  assert.match(html, /href="\.\/getting-started"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /rel="icon" href="\/icon\.png"/);
  assert.match(html, /rax-docs\.theme-mode/);
  assert.doesNotMatch(html, /rax-docs\.theme-palette/);
  assert.doesNotMatch(html, /rax-translations\.theme-/);
  assert.match(html, /aria-label="Appearance, System"/);
  assert.match(html, /data-appearance-trigger="compact"/);
  assert.match(
    html,
    /<a class="skip-link" href="#content">Skip to content<\/a>/,
  );
  assert.match(html, /<main id="content" tabindex="-1">/);
  assert.equal(html.match(/<main\b/g)?.length, 1);
  assert.match(html, /data-mark="application"/);
  assert.doesNotMatch(html, /\/products\/[a-z-]+\.png/);
  assert.match(html, /Runic Artifex Application/);
  assert.match(html, /CS-WebUI/);
  assert.doesNotMatch(
    html,
    /codex-preview|SkeletonPreview|Your site is taking shape/,
  );
});

test('links to the dedicated project website while retaining the documentation identity', async () => {
  const html = await render();

  assert.match(html, /Runic Artifex Documentation/);
  assert.match(
    html,
    /href="https:\/\/runic-artifex\.eu\/"[^>]*>\s*Runic Artifex website/,
  );
});

test('keeps navigation usable before hydration and exposes the Sheet trigger contract', async () => {
  const homeHtml = await render();
  const productsHtml = await render('/products');
  const fallback = homeHtml.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1];

  assert.ok(fallback, 'expected a no-JavaScript navigation fallback');
  assert.match(fallback, /<details class="noscript-nav">/);
  assert.match(fallback, /Mobile navigation without JavaScript/);
  for (const [href, label] of [
    ['./getting-started', 'Start'],
    ['./products', 'Products'],
    ['./views', 'Window and View'],
    ['./architecture', 'Architecture'],
    ['./packages', 'Packages'],
    ['./releases', 'Releases'],
  ]) {
    assert.match(fallback, new RegExp(`href="${href}">${label}<\\/a>`));
  }

  assert.match(
    productsHtml,
    /<noscript>[\s\S]*?href="\.\.\/products" aria-current="page">Products<\/a>[\s\S]*?<\/noscript>/,
  );
  assert.match(homeHtml, /aria-haspopup="dialog"/);
  assert.match(homeHtml, /aria-expanded="false"/);
  assert.match(homeHtml, /data-dialog-trigger=""/);
  assert.match(homeHtml, /data-state="closed"/);
  assert.match(homeHtml, /aria-label="Open documentation navigation"/);
  assert.doesNotMatch(homeHtml, /data-slot="sheet-content"/);
});

test('renders every primary documentation route with one page heading', async () => {
  for (const path of primaryRoutes) {
    const html = await render(path);
    assert.equal(html.match(/<h1\b/g)?.length, 1, path);
    assert.match(html, /<title>[^<]+<\/title>/, path);
  }
});

test('getting started offers the creator and the equivalent template commands', async () => {
  const html = stripMarkup(await render('/getting-started'));
  const version = activeSdkRelease.version;
  assert.ok(html.includes(`dnx RunicArtifex.Create@${version}`));
  assert.match(html, /cd MyApp dotnet tool restore dotnet rax dev/);
  assert.ok(
    html.includes(
      `dotnet new install RunicArtifex.Application.Templates@${version} dotnet new rax-app --name MyApp --frontend react --package-manager npm --host desktop --linux-gtk 3 --desktop-server native --view-models reactiveui`,
    ),
  );
  assert.match(html, /dotnet rax doctor/);
  assert.match(html, /dotnet publish -c Release/);
  assert.doesNotMatch(html, /rax-app-react|--packageManager/);
});

test('create page prerenders the default project and every template choice', async () => {
  const markup = await render('/create');
  const html = stripMarkup(markup);
  const version = activeSdkRelease.version;
  assert.ok(
    html.includes(
      `dnx RunicArtifex.Create@${version} -- MyApp --frontend react --package-manager npm --host desktop --linux-gtk 3 --desktop-server native --view-models reactiveui`,
    ),
  );
  for (const [name, values] of [
    ['frontend', ['react', 'vue', 'svelte', 'sveltekit', 'angular']],
    ['packageManager', ['npm', 'pnpm', 'bun']],
    ['host', ['desktop', 'cswebui']],
    ['linuxGtk', ['3', '4']],
    ['viewModels', ['reactiveui', 'toolkit']],
  ]) {
    const radios = [
      ...markup.matchAll(new RegExp(`<input[^>]*name="${name}"[^>]*>`, 'g')),
    ].map((match) => match[0]);
    assert.deepEqual(
      radios.map((radio) => radio.match(/value="([^"]+)"/)[1]),
      values,
      name,
    );
    assert.equal(
      radios.filter((radio) => /\bchecked\b/.test(radio)).length,
      1,
      name,
    );
    assert.match(radios[0], /\bchecked\b/, `${name} preselects its default`);
  }
  // The preview renders the template source for the default choices.
  assert.match(
    html,
    /host\.OpenWindowAsync(?:&lt;|<)WorkspaceWindow(?:&gt;|>)/,
  );
  assert.match(
    html,
    /return RaxDesktopHost\.Run\(provider, options, hostOptions, RunAsync\);/,
  );
  assert.doesNotMatch(html, /#if|#endif|RaxWindowApp|return RaxCsWebUiHost/);
  // The --application-id text option and the rax-view item template.
  assert.match(markup, /--application-id/);
  assert.match(markup, /placeholder="org\.example\.Notes"/);
  assert.ok(
    html.includes(
      'dotnet new rax-view --name Settings --view-models reactiveui dotnet new rax-view --name Preferences --view-models reactiveui --window',
    ),
  );
  // The creator links the guide that explains the host and ViewModel choices.
  assert.match(markup, /href="[^"]*\/guides\/application\/choosing\/?"/);
});

test('every guide links the glossary', async () => {
  assert.match(
    await render('/guides/application/tutorial'),
    /class="guide-glossary"[\s\S]*?href="[^"]*\/guides\/application\/glossary\/?"/,
  );
  assert.doesNotMatch(
    await render('/guides/application/glossary'),
    /class="guide-glossary"/,
  );
});

test('home page leads with the guided creator', async () => {
  const markup = await render('/');
  assert.ok(
    stripMarkup(markup).includes(
      `dnx RunicArtifex.Create@${activeSdkRelease.version}`,
    ),
  );
  assert.match(markup, /href="[^"]*\/create"/);
});

test('redirects the legacy Runic Artifex Application product slug', async () => {
  const html = await render('/products/runic-toolkit');
  assert.match(
    html,
    /<meta http-equiv="refresh" content="0;url=\/products\/application\/"/,
  );
  assert.match(html, /href="[^"]*products\/application\/?"/);
});

test('product pages use their own product glyph', async () => {
  for (const [slug, mark] of [
    ['flow', 'flow'],
    ['application', 'application'],
    ['desktop', 'desktop'],
    ['cs-webui', 'webui'],
    ['assets', 'assets'],
    ['translations', 'translations'],
    ['translations-editor', 'translations'],
    ['command-line', 'command-line'],
  ]) {
    const html = await render(`/products/${slug}`);
    const title = html.match(/<div class="product-title[\s\S]*?<\/h1>/)?.[0];
    assert.ok(title, slug);
    assert.match(title, new RegExp(`data-mark="${mark}"`), slug);
    assert.doesNotMatch(html, /\/products\/[a-z-]+\.png/, slug);
  }
});

test('builds an accessible branded page for nginx 404 responses', async () => {
  const html = await render('/404');
  assert.match(html, /<h1>No page at this address<\/h1>/);
  assert.match(html, /<form[^>]*action="[^"]*search"[^>]*role="search"/);
  assert.match(html, /href="[^"]*"[^>]*>Documentation home<\/a>/);
  assert.match(html, /<title>Page not found · Runic Artifex<\/title>/);
  assert.match(html, /Skip to content/);
});

test('gives product scope and boundaries a semantic section heading', async () => {
  for (const path of primaryRoutes.filter((route) =>
    route.startsWith('/products/'),
  )) {
    assert.match(
      await render(path),
      /<section id="boundaries">[\s\S]*?<h2>Scope and boundaries<\/h2>/,
      path,
    );
  }
});

test('provides consistent social metadata for each public page', async () => {
  for (const path of primaryRoutes.filter((route) => route !== '/readiness')) {
    const html = await render(path);
    assert.equal(
      readMeta(html, 'property', 'og:title'),
      readMeta(html, 'name', 'twitter:title'),
      path,
    );
    assert.equal(
      readMeta(html, 'property', 'og:description'),
      readMeta(html, 'name', 'twitter:description'),
      path,
    );
  }
});

test('uses one page h1 followed by h2 product-card headings', async () => {
  const html = await render('/products');
  const headings = [
    ...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g),
  ].map((match) => [Number(match[1]), stripMarkup(match[2])]);

  assert.equal(headings[0][0], 1);
  assert.ok(headings.slice(1).every(([level]) => level === 2));
  for (const name of [
    'Runic Artifex Application',
    'Runic Artifex Desktop',
    'Runic Artifex Assets',
    'Runic Artifex Translations',
    'Runic Artifex Command Line',
  ])
    assert.ok(
      headings.some(([, text]) => text === name),
      name,
    );
});

test('uses the canonical Runic Artifex Translations identifiers', async () => {
  const html = await render('/products/translations');
  assert.match(html, /<h1>Runic Artifex Translations<\/h1>/);
  assert.match(html, /rax\.translations\/1/);
  assert.match(html, /RunicArtifex\.Translations\.\*/);
  assert.match(html, /translations/);
  assert.match(
    stripMarkup(html),
    /released independently from the Runic Artifex SDK/,
  );
  assert.ok(
    html.includes('translations/blob/v0.17.0/eng/release/notes/0.17.0.md'),
  );
  assert.doesNotMatch(html, /releases\/tag\/v0\.9\.0/);
  assert.doesNotMatch(html, /independent preview is not yet published/);
});

test('keeps CS-WebUI as an already independent product', async () => {
  const html = await render('/products/cs-webui');
  assert.match(html, /CS-WebUI is maintained separately/);
  assert.match(html, /github\.com\/Runic-Artifex\/cs-webui\/releases/);
  assert.doesNotMatch(html, /independent preview is not yet published/);
});

test('releases names the independently released products', async () => {
  const html = await render('/releases');
  const text = stripMarkup(html);
  assert.match(
    text,
    /Command Line 0\.16\.0 on NuGet and Translations 0\.17\.0 on NuGet and npm/,
  );
  assert.ok(
    html.includes('command-line/blob/v0.16.0/eng/release/notes/0.16.0.md'),
  );
  assert.ok(
    html.includes('translations/blob/v0.17.0/eng/release/notes/0.17.0.md'),
  );
  assert.ok(html.includes('translations/releases/tag/editor-v0.2.0'));
  assert.match(text, /Translations Editor 0\.2\.0 is released/);
  assert.doesNotMatch(text, /not (yet )?published|previews are not/);
});

test('presents the Translations Editor as a released desktop application', async () => {
  const installGuide =
    'https://github.com/Runic-Artifex/translations/blob/editor-v0.2.0/apps/translations-editor/docs/editor-distribution.md#download-and-install';
  const html = await render('/products/translations-editor');
  const text = stripMarkup(html);
  assert.match(text, /Translations Editor 0\.2\.0/);
  assert.match(text, /tagged editor-v(?:<|&lt;)version(?:>|&gt;)/);
  assert.match(
    text,
    /The current release, 0\.2\.0 , is a prerelease built on Runic Artifex SDK 0\.25\.0\./,
  );
  assert.match(
    text,
    /Linux x64 \(deb, rpm, AppImage and tar\.gz\), macOS on Apple silicon \(dmg\) and Windows x64 \(zip\)/,
  );
  assert.match(text, /The packages are unsigned/);
  assert.ok(html.includes(`href="${installGuide}"`));
  // The primary action opens the install guide.
  assert.match(
    html,
    /button--primary" href="[^"]*editor-distribution\.md#download-and-install">(?:<!---->)?Downloads/,
  );
  assert.ok(html.includes('translations/releases/tag/editor-v0.2.0'));
  // The Editor is listed with the released products, not beside the retired Flow.
  for (const path of ['/', '/products']) {
    const page = await render(path);
    assert.match(page, /href="[^"]*products\/translations-editor"/, path);
    assert.doesNotMatch(stripMarkup(page), /source-only/, path);
  }
  for (const path of [
    '/products/translations-editor',
    '/products/translations',
    '/architecture',
    '/guides/translations',
  ])
    assert.doesNotMatch(
      stripMarkup(await render(path)),
      /source-only|source only|outside (this|the) SDK preview|not yet published|preview pending/i,
      path,
    );
});

test('links SDK release notes and renders active SDK install commands', async () => {
  for (const path of primaryRoutes.filter(
    (route) =>
      ![
        '/products/translations',
        '/products/translations-editor',
        '/products/command-line',
        '/products/cs-webui',
        '/products/flow',
      ].includes(route),
  )) {
    assert.match(
      await render(path),
      /<a href="[^"#]*releases">Release notes<\/a>/,
      path,
    );
  }
  const packageHtml = await render('/packages');
  for (const row of releaseDocs.catalogRows) {
    const command = packageInstallCommand(row);
    if (command) {
      assert.match(
        packageHtml,
        new RegExp(command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      );
    }
  }
  assert.match(packageHtml, /Templates on NuGet/);
  assert.match(packageHtml, /Effect bindings on npm/);
  assert.doesNotMatch(
    packageHtml,
    />(?:views-effect|administration-windows) on /,
  );
  const applicationHtml = await render('/products/application');
  for (const name of [
    'RunicArtifex.Application.Views',
    'RunicArtifex.Application.Testing',
    'RunicArtifex.Application.Views.ReactiveUI',
    'RunicArtifex.Application.Templates',
    'RunicArtifex.Create',
    '@runic-artifex/svelte',
    '@runic-artifex/views-effect',
  ])
    assert.ok(applicationHtml.includes(name), name);
  assert.doesNotMatch(applicationHtml, /RunicArtifex\.Application\.Bridge/);
});

// tests/link-check.test.mjs checks every link and fragment in the build.

test('published release is consistent across onboarding, catalog and release notes', async () => {
  for (const route of ['/packages', '/releases', '/getting-started']) {
    const html = await render(route);
    assert.ok(html.includes(activeSdkRelease.version), route);
    assert.doesNotMatch(
      html,
      /unpublished candidate|release authority|two-hour soak/i,
    );
  }
  for (const route of ['/releases', '/getting-started'])
    assert.ok((await render(route)).includes(activeSdkRelease.url), route);
});

test('names the SDK release Runic Artifex SDK (D079.35)', async () => {
  const sdk = `Runic Artifex SDK ${activeSdkRelease.version}`;
  const releases = stripMarkup(await render('/releases'));
  assert.equal(releases.split(sdk).length - 1, 2, 'summary and section title');
  assert.ok(stripMarkup(await render('/products/desktop')).includes(sdk));
  assert.ok(
    stripMarkup(await render('/products/application')).includes(
      `Runic Artifex Application in SDK ${activeSdkRelease.version}`,
    ),
  );
  // The former form, without "Artifex", in a status title or summary.
  for (const route of [
    '/releases',
    '/products/desktop',
    '/products/application',
  ])
    assert.doesNotMatch(
      stripMarkup(await render(route)),
      /Runic (SDK|Application in SDK) \d/,
      route,
    );
});

test('product documentation areas link to their owning guides', async () => {
  const github = 'https://github.com/Runic-Artifex/';
  for (const [slug, guide] of [
    ['application', '/guides/application/'],
    ['desktop', '/guides/desktop/host-selection/'],
    ['assets', '/guides/assets/'],
    [
      'translations',
      `${github}translations/blob/main/docs/guides/translations/quickstart-dotnet.md`,
    ],
    ['command-line', `${github}command-line/blob/v0.16.0/README.md`],
    [
      'translations-editor',
      `${github}translations/blob/editor-v0.2.0/apps/translations-editor/docs/editor-distribution.md#download-and-install`,
    ],
  ]) {
    const html = await render(`/products/${slug}`);
    assert.match(html, /id="guides"/);
    assert.ok(html.includes(`href="${guide}"`), slug);
  }
  const translations = await render('/products/translations');
  for (const quickstart of [
    'quickstart-vite.md',
    'quickstart-sveltekit.md',
    'libraries.md',
    'composition.md',
    'translators.md',
    'migrate-resx.md',
    'migrate-i18next.md',
    'rax-views.md',
  ])
    assert.ok(
      translations.includes(
        `href="${github}translations/blob/main/docs/guides/translations/${quickstart}"`,
      ),
      quickstart,
    );
});

const supportLabels = {
  'ci-verified': 'CI-verified',
  'packaged-unverified': 'Packaged, not CI-verified',
  unsupported: 'Unsupported',
};

test('synchronized support data has the format the page renders', () => {
  // Fails a snapshot refresh loudly when eng/support.json changes format.
  assert.equal(support.schemaVersion, 1);
  assert.deepEqual(Object.keys(support.statuses), Object.keys(supportLabels));
  for (const host of support.hosts)
    for (const target of host.targets)
      assert.ok(
        Object.hasOwn(supportLabels, target.status),
        `${host.id} ${target.rid}: unknown status ${target.status}`,
      );
});

test('renders the support matrix from the synchronized SDK data', async () => {
  const html = await render('/support');
  const text = stripMarkup(html);
  const matrix = html.match(
    /aria-label="Support by host and runtime identifier"[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/,
  )?.[1];
  assert.ok(matrix, 'expected the support matrix table');
  const rows = new Map(
    [...matrix.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([, row]) => [
      row.match(/<th scope="row"><code>([^<]+)<\/code><\/th>/)?.[1],
      [...row.matchAll(/<td data-status="([^"]+)"[^>]*>([^<]*)<\/td>/g)].map(
        ([, status, label]) => ({ status, label }),
      ),
    ]),
  );
  const rids = [
    ...new Set(
      support.hosts.flatMap((host) => host.targets.map((target) => target.rid)),
    ),
  ];
  assert.deepEqual([...rows.keys()], rids);
  for (const rid of rids) {
    const expected = support.hosts.map((host) => {
      const status =
        host.targets.find((target) => target.rid === rid)?.status ??
        'unsupported';
      return { status, label: supportLabels[status] };
    });
    assert.deepEqual(rows.get(rid), expected, rid);
  }
  for (const host of support.hosts)
    for (const target of host.targets)
      if (target.status !== 'ci-verified')
        assert.ok(text.includes(target.reason), target.reason);
  for (const status of Object.keys(supportLabels))
    assert.ok(text.includes(support.statuses[status]), status);
  for (const requirement of support.requirements)
    assert.ok(text.includes(requirement.note), requirement.id);

  const home = await render();
  const primary = home.match(/<nav class="desktop-nav"[\s\S]*?<\/nav>/)?.[0];
  assert.ok(
    primary && !primary.includes('support'),
    'Support stays out of the header',
  );
  assert.match(
    home,
    /<footer[\s\S]*href="\.\/support">Supported platforms<\/a>/,
  );
});

test('states the 1.0 support policy and links each SDK release guide at main', async () => {
  const html = await render('/support/policy');
  const text = stripMarkup(html);
  assert.match(
    text,
    /This policy takes effect with 1\.0\.0\. Until then every release is a preview/,
  );
  assert.match(
    text,
    /RunicArtifex\.Application\.Views\.CsWebUi and, since 0\.23\.0, RunicArtifex\.Spelling are the preview packages/,
  );
  assert.match(
    text,
    /Bug and security fixes ship in a patch of the latest minor only/,
  );
  for (const repository of ['sdk', 'command-line', 'translations'])
    assert.ok(
      html.includes(
        `href="https://github.com/Runic-Artifex/${repository}/blob/main/eng/release/README.md#versioning-and-support-from-10"`,
      ),
      `expected the ${repository} release guide`,
    );
  assert.match(
    await render('/support'),
    /href="\.\/policy"|href="[^"]*support\/policy\/?"/,
  );
});
