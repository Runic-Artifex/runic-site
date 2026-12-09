import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import activeSdkRelease from '../src/lib/active-sdk-release.json' with { type: 'json' };
import manifest from '../sources/api-inputs.json' with { type: 'json' };
import { finishApiPackages } from '../scripts/api-postprocess.mjs';
import { digestInputs } from '../scripts/source-inputs.mjs';
import {
  ApiReference,
  leadSentence,
  learnUrl,
  shortName,
} from '../src/lib/api-core.ts';
import { apiPackageSlug } from '../src/lib/api-paths.ts';

const docsRoot = fileURLToPath(new URL('../', import.meta.url));
const apiRoot = join(docsRoot, 'sources/api');
const buildApi = join(docsRoot, 'build/api');

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(join(directory, entry.name))
      : [join(directory, entry.name)],
  );
}

const models = Object.fromEntries(
  manifest.packages.map((pin) => [
    pin.file,
    JSON.parse(readFileSync(join(apiRoot, pin.file), 'utf8')),
  ]),
);
const reference = new ApiReference(manifest, models);

test('API inputs cover exactly the library packages of the active release', async () => {
  assert.equal(manifest.release, activeSdkRelease.version);
  // NuGet packages without a managed library, such as the native server's,
  // are listed instead of pinned.
  const withoutLibrary = new Set(manifest.withoutLibrary ?? []);
  for (const id of withoutLibrary)
    assert.ok(
      activeSdkRelease.packages.some(
        (entry) =>
          entry.identity === id && entry.installKind === 'nuget-package',
      ),
      `${id} is not a NuGet package of the active release`,
    );
  const expected = activeSdkRelease.packages
    .filter((entry) =>
      ['nuget-package', 'npm-package'].includes(entry.installKind),
    )
    .map((entry) => entry.identity)
    .filter((identity) => !withoutLibrary.has(identity))
    .sort();
  assert.deepEqual(
    manifest.packages.map((pin) => pin.package).sort(),
    expected,
  );
  // A package that ships on a version of its own records it in the catalog.
  const versions = new Map(
    activeSdkRelease.packages.map((entry) => [entry.identity, entry.version]),
  );
  for (const pin of manifest.packages) {
    assert.equal(
      pin.version,
      versions.get(pin.package) ?? activeSdkRelease.version,
      pin.package,
    );
    if (pin.ecosystem === 'nuget') {
      assert.match(pin.sha512, /^[A-Za-z0-9+/]{86}==$/, pin.package);
      assert.match(pin.framework, /^net\d+\.\d+/, pin.package);
      assert.ok(
        pin.url.startsWith('https://api.nuget.org/v3-flatcontainer/'),
        pin.url,
      );
    } else {
      assert.match(pin.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/, pin.package);
      assert.ok(pin.url.startsWith('https://registry.npmjs.org/'), pin.url);
    }
    assert.equal(models[pin.file].package, pin.package);
    assert.equal(models[pin.file].version, pin.version);
  }
  assert.equal(
    await digestInputs(
      apiRoot,
      manifest.packages.map((pin) => pin.file),
    ),
    manifest.contentDigest,
  );
  const checkedIn = files(apiRoot)
    .map((file) => file.slice(apiRoot.length + 1))
    .sort();
  assert.deepEqual(checkedIn, manifest.packages.map((pin) => pin.file).sort());
});

test('API inputs and rendered pages stay within their size budgets', () => {
  const inputs =
    files(apiRoot).reduce((total, file) => total + statSync(file).size, 0) +
    statSync(join(docsRoot, 'sources/api-inputs.json')).size;
  // 4.75 MiB since 0.25.0, whose RunicArtifex names need about 4.51 MiB;
  // 4.5 MiB since 0.23.0 added RunicArtifex.Spelling (preview), which with the
  // interaction lifetime needs about 4.29 MiB (0.22.0 needed about 4.24 MiB);
  // 4.25 MiB since 0.19.0 added the side panel, the close drain, window
  // placement, per-window services and the hosted region appearance, which
  // need about 4.16 MiB; 4 MiB since 0.17.0 added the application locale, Runic's own text
  // (RunicArtifex.Application.Views.Translations and @runic-artifex/views-translations),
  // appearance, shared clients and hosted application windows, which need
  // about 3.85 MiB; 3.75 MiB since 0.16.0 added view requests, window management, forms,
  // query collections, blobs, region collections, navigation paths and the
  // platform test fakes, about 400 public types that need about 3.53 MiB;
  // 2.75 MiB since 0.14.0 and 2.5 MiB since 0.12.0.
  assert.ok(inputs <= 4.75 * 1024 * 1024, `inputs are ${inputs} bytes`);
  // Each page, and the whole reference as served compressed, including the
  // __data.json payloads that client-side navigation loads. 288 KiB per page
  // since 0.24.0, whose @runic-artifex/views package page with the codegen
  // entry, command handles, interaction controllers and field members needs
  // about 275 KiB; 272 KiB since 0.23.0, whose RunicArtifex.Desktop.DesktopWindow page with the developer
  // tools command, side panel drops and window icon needs about 257 KiB;
  // 256 KiB (RunicArtifex.Desktop.DesktopWindow needs about 249 KiB at 0.19.0) since 0.18.0, whose @runic-artifex/views package page with the hosted
  // regions, component and instance APIs needs about 241 KiB; 224 KiB
  // since npm exports have pages of their own and package pages list the
  // first sentence of each summary: the @runic-artifex/views package page
  // needs about 197 KiB, RunicArtifex.Desktop.DesktopWindow about 168 KiB; 416 KiB
  // since 0.16.0, whose @runic-artifex/views page with every function and
  // type alias inline needed about 392 KiB, 272 KiB since 0.14.0 and 224 KiB
  // since 0.13.0.
  let compressed = 0;
  for (const file of files(buildApi)) {
    if (!file.endsWith('.html') && !file.endsWith('__data.json')) continue;
    const bytes = readFileSync(file);
    if (file.endsWith('.html'))
      assert.ok(bytes.length <= 288 * 1024, `${file} is ${bytes.length} bytes`);
    compressed += gzipSync(bytes).length;
  }
  // 11 MiB since 0.25.0, whose RunicArtifex names and the rename's redirect
  // pages need about 10.73 MiB; 10.75 MiB since 0.24.0, whose Views codegen entry, command handles,
  // interaction controllers, field members and hosted region loading need
  // about 10.40 MiB; 10 MiB since 0.20.0, whose Bridge analyzers, development source map,
  // handler timing, trace context and Angular component mode need about
  // 9.80 MiB; 9.75 MiB since 0.19.0, which needed about 9.57 MiB; 9.5 MiB since 0.18.0,
  // which needs about 9.38 MiB; 9.25 MiB since 0.17.0,
  // which needs about 8.96 MiB; 8.75 MiB since the
  // about 300 functions, constants and type aliases of the
  // npm packages have pages of their own, which needs about 8.36 MiB; 7.5 MiB
  // since 0.16.0, 6 MiB since 0.15.0, 5.75 MiB since 0.14.0, 5.5 MiB since
  // 0.13.0 and 5.25 MiB since the platform services of 0.11.0.
  assert.ok(
    compressed <= 11 * 1024 * 1024,
    `the reference is ${compressed} bytes gzipped`,
  );
});

test('every package and type has its page', () => {
  let pages = 0;
  for (const pkg of reference.packages) {
    const packageHtml = readFileSync(
      join(buildApi, pkg.slug, 'index.html'),
      'utf8',
    );
    assert.equal(packageHtml.match(/<h1\b/g)?.length, 1, pkg.id);
    for (const view of pkg.groups.flatMap((group) => group.types)) {
      // The package page lists every type under its anchor, which links that
      // once led to inline npm entries keep reaching.
      assert.ok(packageHtml.includes(`id="${view.anchor}"`), view.type.id);
      // Every type and npm export but a re-export has a page.
      assert.equal(
        view.page,
        pkg.ecosystem === 'nuget' || view.type.kind !== 'reexport',
        view.type.id,
      );
      if (view.page) {
        assert.ok(packageHtml.includes(`href="${view.href}"`), view.type.id);
        const html = readFileSync(
          join(buildApi, pkg.slug, view.slug, 'index.html'),
          'utf8',
        );
        assert.equal(html.match(/<h1\b/g)?.length, 1, view.type.id);
        pages++;
      }
    }
  }
  assert.ok(pages > 1000, `only ${pages} type pages`);
  assert.equal(apiPackageSlug('@runic-artifex/views'), 'runic-artifex-views');
  assert.equal(apiPackageSlug('RunicArtifex.Assets'), 'RunicArtifex.Assets');
  const catalog = readFileSync(
    join(docsRoot, 'build/packages/index.html'),
    'utf8',
  );
  assert.ok(catalog.includes('href="../api/RunicArtifex.Assets"'));
});

test('search indexes one entry per API type within the index budget', () => {
  const index = JSON.parse(
    readFileSync(join(docsRoot, 'build/search-index.json'), 'utf8'),
  );
  const urls = new Set(index.entries.map((entry) => entry.u));
  let types = 0;
  for (const pkg of reference.packages)
    for (const view of pkg.groups.flatMap((group) => group.types)) {
      assert.ok(urls.has(view.href), view.href);
      types++;
    }
  assert.equal(
    index.entries.filter((entry) => entry.u.startsWith('/api/')).length,
    types,
  );
});

test('renders documentation with links for crefs and escapes text', () => {
  const api = new ApiReference(
    {
      release: '1.0.0',
      extractors: {},
      contentDigest: '',
      packages: [
        {
          ecosystem: 'nuget',
          package: 'Demo',
          version: '1.0.0',
          url: 'https://api.nuget.org/v3-flatcontainer/demo/1.0.0/demo.1.0.0.nupkg',
          file: 'dotnet/Demo.json',
        },
      ],
    },
    {
      'dotnet/Demo.json': {
        package: 'Demo',
        version: '1.0.0',
        types: [
          {
            id: 'T:Demo.Widget',
            namespace: 'Demo',
            name: 'Widget',
            kind: 'class',
            signature: ['public class ', ['Widget', 'T:Demo.Widget']],
            docs: {
              summary: [
                'Uses <b> & ',
                { see: 'M:Demo.Widget.Run(System.String)' },
                ', ',
                { see: 'T:System.String' },
                ' and ',
                { see: 'T:Other.Unknown' },
                { href: 'javascript:alert(1)', t: 'bad' },
              ],
            },
            members: [
              {
                id: 'M:Demo.Widget.Run(System.String)',
                kind: 'method',
                name: 'Run',
                signature: ['public void Run(string value)'],
              },
              {
                id: 'M:Demo.Widget.Run(System.Int32)',
                kind: 'method',
                name: 'Run',
                signature: ['public void Run(int value)'],
              },
            ],
          },
        ],
      },
    },
  );
  const html = api.docs(api.packages[0].groups[0].types[0].type);
  assert.match(html, /Uses &lt;b&gt; &amp; /);
  assert.match(
    html,
    /<a href="\/api\/Demo\/Demo.Widget\/#Run"><code>Widget.Run<\/code><\/a>/,
  );
  assert.match(
    html,
    /<a href="https:\/\/learn.microsoft.com\/dotnet\/api\/system.string"><code>String<\/code><\/a>/,
  );
  assert.match(html, /<code>Unknown<\/code>/);
  assert.doesNotMatch(html, /javascript:/);
  assert.equal(
    api.href('M:Demo.Widget.Run(System.Int32)'),
    '/api/Demo/Demo.Widget/#Run-2',
  );
  assert.equal(
    learnUrl('T:System.Collections.Generic.List`1'),
    'https://learn.microsoft.com/dotnet/api/system.collections.generic.list-1',
  );
  assert.equal(learnUrl('T:RunicArtifex.Assets.AssetPath'), null);
  assert.equal(
    shortName('M:Demo.Widget.#ctor(System.String)'),
    'Widget.constructor',
  );
});

test('resolves inheritdoc and positional record parameters across packages', () => {
  const base = {
    package: 'Base',
    version: '1',
    types: [
      {
        id: 'T:A.IService',
        kind: 'interface',
        members: [
          { id: 'M:A.IService.Start', docs: { summary: ['Starts it.'] } },
        ],
      },
      {
        id: 'T:A.Root',
        kind: 'class',
        docs: { summary: ['Root type.'] },
        members: [{ id: 'P:A.Root.Name', docs: { summary: ['The name.'] } }],
      },
    ],
  };
  const derived = {
    package: 'Derived',
    version: '1',
    types: [
      {
        id: 'T:B.Service',
        kind: 'class',
        base: 'T:A.Root',
        interfaces: ['T:A.IService'],
        docs: { inheritdoc: {} },
        members: [
          { id: 'M:B.Service.Start', docs: { inheritdoc: {} } },
          {
            id: 'P:B.Service.Name',
            docs: { inheritdoc: {}, remarks: ['Own.'] },
          },
          {
            id: 'M:B.Service.Other',
            docs: { inheritdoc: { cref: 'M:A.IService.Start' } },
          },
          {
            id: 'M:B.Service.Lost',
            docs: { inheritdoc: { cref: 'M:X.Gone' } },
          },
        ],
      },
      {
        id: 'T:B.Point',
        kind: 'record',
        docs: {
          summary: ['A point.'],
          params: [{ name: 'X', doc: ['Across.'] }],
        },
        members: [{ id: 'P:B.Point.X', kind: 'property', name: 'X' }],
      },
    ],
  };
  finishApiPackages([base, derived]);
  const [service, point] = derived.types;
  assert.deepEqual(service.docs, { summary: ['Root type.'] });
  assert.equal(service.inherited, 'T:A.Root');
  const [start, name, other, lost] = service.members;
  assert.deepEqual(start.docs.summary, ['Starts it.']);
  assert.equal(start.inherited, 'M:A.IService.Start');
  assert.deepEqual(name.docs, { summary: ['The name.'], remarks: ['Own.'] });
  assert.equal(other.inherited, 'M:A.IService.Start');
  assert.deepEqual(lost.docs, { inheritdoc: { cref: 'M:X.Gone' } });
  assert.deepEqual(point.members[0].docs.summary, ['Across.']);
});

test('the checked-in reference resolves most inheritdoc and cross references', () => {
  let inherited = 0;
  let unresolved = 0;
  for (const model of Object.values(models))
    for (const type of model.types)
      for (const entry of [type, ...(type.members ?? [])]) {
        if (entry.inherited) inherited++;
        // Documentation inherited from .NET itself keeps its cref and links to
        // Microsoft Learn; only other unresolved entries count.
        const cref = entry.docs?.inheritdoc?.cref ?? '';
        if (entry.docs?.inheritdoc && !/^[A-Z]:(System|Microsoft)\./.test(cref))
          unresolved++;
      }
  assert.ok(inherited > 50, `${inherited} inherited`);
  assert.ok(unresolved < inherited / 2, `${unresolved} unresolved`);
});

test('signatures reference only public types of the reference packages', () => {
  const publicTypes = new Set(
    Object.values(models).flatMap((model) =>
      model.types.map((type) => type.id),
    ),
  );
  // Internal types of the documented assemblies share their namespaces. A
  // Runic extension class in a .NET namespace, such as
  // Microsoft.Extensions.DependencyInjection, does not make that namespace's
  // .NET types internal ones.
  const namespaces = new Set(
    Object.values(models)
      .filter((model) => model.framework)
      .flatMap((model) => model.types.map((type) => type.namespace))
      .filter((namespace) => !/^(System|Microsoft)(\.|$)/.test(namespace)),
  );
  const failures = [];
  for (const model of Object.values(models).filter((m) => m.framework))
    for (const type of model.types) {
      const refs = [
        type.base,
        ...(type.interfaces ?? []),
        ...[type, ...(type.members ?? [])].flatMap((entry) =>
          entry.signature.filter(Array.isArray).map((part) => part[1]),
        ),
      ].filter(Boolean);
      for (const ref of refs) {
        const namespace = ref.slice(2).split('.').slice(0, -1).join('.');
        if (namespaces.has(namespace) && !publicTypes.has(ref))
          failures.push(`${type.id} -> ${ref}`);
      }
    }
  assert.deepEqual(failures, []);
});

test('signatures carry nullable reference annotations', () => {
  // Since 0.19.0 the Bridge descriptors are no longer generic over the
  // ViewModel (sdk#901), so the constraint is checked on a query
  // collection instead.
  const descriptor = models[
    'dotnet/RunicArtifex.Application.Views.json'
  ].types.find(
    (type) =>
      type.id ===
      'T:RunicArtifex.Application.Views.Generated.CommandDescriptor',
  );
  const text = (parts) =>
    parts.map((part) => (typeof part === 'string' ? part : part[0])).join('');
  const execute = descriptor.members.find((m) => m.name === 'ExecuteAsync');
  assert.equal(
    text(execute.signature),
    'public Func<object, CancellationToken, object?, Task>? ExecuteAsync { get; init; }',
  );
  const collection = models[
    'dotnet/RunicArtifex.Application.Views.json'
  ].types.find(
    (type) =>
      type.id === 'T:RunicArtifex.Application.Views.RaxQueryCollection`2',
  );
  assert.equal(
    text(collection.signature),
    'public sealed class RaxQueryCollection<TRow, TKey> : INotifyPropertyChanged, IDisposable where TKey : notnull',
  );
});

test('links inheritdoc from framework types to Microsoft Learn', () => {
  const model = {
    package: 'Demo',
    version: '1',
    types: [
      {
        id: 'T:Demo.Thing',
        kind: 'class',
        interfaces: [
          'T:System.ComponentModel.INotifyPropertyChanged',
          'T:System.IDisposable',
        ],
        members: [
          { id: 'M:Demo.Thing.Dispose', docs: { inheritdoc: {} } },
          { id: 'E:Demo.Thing.PropertyChanged', docs: { inheritdoc: {} } },
          { id: 'M:Demo.Thing.ToString', docs: { inheritdoc: {} } },
          { id: 'M:Demo.Thing.Other', docs: { inheritdoc: {} } },
        ],
      },
    ],
  };
  finishApiPackages([model]);
  assert.deepEqual(
    model.types[0].members.map((member) => member.docs.inheritdoc.cref),
    [
      'M:System.IDisposable.Dispose',
      'E:System.ComponentModel.INotifyPropertyChanged.PropertyChanged',
      'M:System.Object.ToString',
      undefined,
    ],
  );
});

test('hides interfaces internal to another documented assembly', () => {
  const declaration = (...interfaces) => [
    'public sealed class Transport : ',
    ...interfaces.flatMap((id, index) => [
      ...(index ? [', '] : []),
      [id.split('.').at(-1), id],
    ]),
  ];
  const library = {
    package: 'Demo',
    framework: 'net10.0',
    types: [{ id: 'T:Demo.IPublic', namespace: 'Demo', signature: [] }],
  };
  const host = {
    package: 'Demo.Host',
    framework: 'net10.0',
    types: [
      ['T:Demo.IPublic', 'T:Demo.IInternal', 'T:System.IDisposable'],
      ['T:Demo.IInternal', 'T:System.IDisposable'],
      ['T:System.IDisposable', 'T:Demo.IInternal'],
      ['T:Demo.IInternal'],
    ].map((interfaces, index) => ({
      id: `T:Demo.Host.Transport${index}`,
      namespace: 'Demo.Host',
      interfaces,
      signature: declaration(...interfaces),
    })),
  };
  finishApiPackages([library, host]);
  assert.deepEqual(
    host.types.map((type) => [
      type.interfaces,
      type.signature
        .map((part) => (Array.isArray(part) ? part[0] : part))
        .join(''),
    ]),
    [
      [
        ['T:Demo.IPublic', 'T:System.IDisposable'],
        'public sealed class Transport : IPublic, IDisposable',
      ],
      [['T:System.IDisposable'], 'public sealed class Transport : IDisposable'],
      [['T:System.IDisposable'], 'public sealed class Transport : IDisposable'],
      [undefined, 'public sealed class Transport'],
    ],
  );
});

test('package pages list the first sentence of a summary', () => {
  assert.deepEqual(
    leadSentence([
      'Wires an ',
      { c: '<input>' },
      ' to a field, e.g. a text box. Then it commits on blur.',
    ]),
    ['Wires an ', { c: '<input>' }, ' to a field, e.g. a text box.'],
  );
  assert.deepEqual(
    leadSentence(['Starts it.', { c: 'start()' }, ' returns at once.']),
    ['Starts it.'],
  );
  assert.deepEqual(leadSentence(['Creates one:', { pre: 'create()' }]), [
    'Creates one:',
  ]);
  assert.deepEqual(
    leadSentence([{ p: ['First paragraph.'] }, { p: ['Second.'] }]),
    ['First paragraph.'],
  );
  assert.deepEqual(leadSentence(['Version 0.16 or later']), [
    'Version 0.16 or later',
  ]);
  assert.deepEqual(leadSentence(undefined), []);
});
