import type { MarkName } from '#lib/brand/Mark.svelte';
import { activeVersionForProduct } from '#lib/release-docs.js';

type ReleaseProductId = string;
type ReleaseMetadata = {
  releaseProduct: string;
  version: string | null;
  versionState: 'published' | 'unpublished' | 'unassigned';
  availability: 'active';
};

export type Product = {
  slug: string;
  name: string;
  shortName: string;
  /** The product's glyph in the brand marks. */
  mark: MarkName;
  /** A short description of what the product is, shown under its name. */
  kicker: string;
  summary: string;
  description: string;
  releaseProduct: ReleaseProductId | null;
  /** Further catalog components whose packages the product page lists. */
  includedReleaseProducts?: ReleaseProductId[];
  version: string | null;
  versionState: 'published' | 'unpublished' | 'unassigned';
  source: string;
  guides?: { href: string; label: string }[];
  bestFor: string[];
  boundaries: string[];
  availability?: 'active' | 'archived' | 'independent';
  transitioning?: boolean;
  releaseNotes?: string;
  kind?: 'package-family' | 'application';
  /** A desktop application's release downloads, shown in its release status. */
  downloads?: {
    /** The release tag pattern, such as `editor-v<version>`. */
    tag: string;
    /** Before 1.0 every release is a prerelease. */
    prerelease: boolean;
    /** The SDK release the current version is built on. */
    sdkVersion: string;
    /** The systems and package formats each release has. */
    packages: string;
    /** Whether the packages are code-signed. */
    signed: boolean;
    /** The install guide at the current release's tag. */
    installGuide: string;
  };
  related?: {
    href: 'products/translations/' | 'products/translations-editor/';
    label: string;
  };
};

function releaseVersion(product: ReleaseProductId) {
  return (
    activeVersionForProduct(product) ?? {
      state: 'unassigned' as const,
      value: null,
    }
  );
}

function releaseMetadata(releaseProduct: ReleaseProductId): ReleaseMetadata {
  const version = releaseVersion(releaseProduct);
  return {
    releaseProduct,
    version: version.value,
    versionState: version.state,
    availability: 'active',
  };
}

export const products: Product[] = [
  {
    slug: 'flow',
    guides: [
      {
        href: '/guides/application/',
        label: 'Migrate to Application',
      },
    ],
    name: 'Runic Artifex Flow',
    shortName: 'Flow',
    mark: 'flow',
    kicker: 'Historical project',
    summary:
      'Historical Runic Artifex Flow information and migration guidance.',
    description:
      'Runic Artifex Flow is retired. New applications should use Runic Artifex Application for explicit Window and View contracts with generated TypeScript clients.',
    releaseProduct: null,
    version: null,
    versionState: 'unassigned',
    availability: 'archived',
    source:
      'https://github.com/Runic-Artifex/sdk/blob/main/packages/dotnet/RunicArtifex.Application.Views/README.md',
    bestFor: [
      'Understanding an older Runic Artifex integration before migrating',
    ],
    boundaries: [
      'No current SDK package or forwarding package is published under the Runic Artifex Flow name',
    ],
  },
  {
    slug: 'application',
    guides: [
      {
        href: '/guides/application/',
        label: 'Application guide',
      },
      {
        href: '/guides/application/tutorial/',
        label: 'Windows and Views, step by step',
      },
      {
        href: '/guides/application/existing-app/',
        label: 'Add Runic Artifex to an existing app',
      },
      {
        href: '/guides/application/migrations/wpf-incremental/',
        label: 'Adopt Runic Artifex incrementally in WPF',
      },
      {
        href: '/guides/application/architecture/',
        label: 'Application architecture',
      },
    ],
    name: 'Runic Artifex Application',
    shortName: 'Application',
    mark: 'application',
    kicker: 'Window and View model',
    summary:
      'Compose typed .NET Windows and Views with generated TypeScript clients for browser frontends.',
    description:
      'Runic Artifex Application uses explicit partial Window and View types to connect scoped .NET ViewModels to ordinary TypeScript clients and framework components. The browser framework owns rendering; .NET constructs each logical View and owns its model and operation lifetime.',
    ...releaseMetadata('application'),
    // Optional navigation/presentation integrations and frontend/template packages.
    includedReleaseProducts: [
      'navigation',
      'application-wpf',
      'templates',
      'views-effect',
      'views-translations',
      'svelte',
    ],
    source:
      'https://github.com/Runic-Artifex/sdk/tree/main/packages/dotnet/RunicArtifex.Application.Views',
    bestFor: [
      'Composing typed Windows and Views over .NET ViewModels',
      'Using generated TypeScript clients from React, Vue, Svelte, Angular, or plain TypeScript',
      'Keeping browser rendering and .NET application lifetimes explicit',
    ],
    boundaries: [
      'Does not own UI languages, flow, command-line parsing, localization, or assets',
      'Requires explicit Window and View contracts; it does not discover ViewModels by a legacy marker',
      'Rendering frameworks own the visual tree; .NET owns logical Views and their ViewModel scopes',
    ],
  },
  {
    slug: 'desktop',
    guides: [
      {
        href: '/guides/desktop/host-selection/',
        label: 'Choose a desktop host',
      },
      {
        href: '/guides/desktop-services/',
        label: 'Native desktop services',
      },
      {
        href: '/guides/desktop/shipping/',
        label: 'Ship a Desktop application',
      },
    ],
    name: 'Runic Artifex Desktop',
    shortName: 'Desktop',
    mark: 'desktop',
    kicker: 'Native presentation',
    summary:
      'Present web-powered Runic Artifex applications in native windows through explicit browser and embedded-WebView policies.',
    description:
      'Runic Artifex Desktop hosts browser and embedded-WebView presentations. Linux applications explicitly choose GTK3/WebKitGTK 4.1 or the optional GTK4/WebKitGTK 6 adapter. Windows NativeAOT embeds the WebView2 loader; the Edge WebView2 Runtime remains a prerequisite. Platform adapters add file dialogs, notifications, appearance settings, application handoff and inhibition.',
    ...releaseMetadata('desktop'),
    // RunicArtifex.Spelling (preview) checks spelling beside the Desktop platform checkers.
    includedReleaseProducts: ['spelling'],
    source:
      'https://github.com/Runic-Artifex/sdk/tree/main/packages/dotnet/RunicArtifex.Desktop',
    bestFor: [
      'Native-window presentation for C# application backends',
      'TypeScript+Effect frontends using the shared Desktop contract',
      'Explicit browser, embedded-WebView, availability, and fallback policies',
    ],
    boundaries: [
      'Owns presentation hosting and lifecycle, not application composition, assets, localization, or domain commands',
      'C# and TypeScript+Effect are peer implementations with deliberate language-specific APIs',
      'Does not depend on WebUI or CivetWeb; CS-WebUI remains a separate upstream WebUI compatibility product',
    ],
  },
  {
    slug: 'cs-webui',
    guides: [
      {
        href: 'https://github.com/Runic-Artifex/cs-webui/blob/main/README.md',
        label: 'CS-WebUI getting started',
      },
    ],
    name: 'CS-WebUI',
    shortName: 'CS-WebUI',
    mark: 'webui',
    kicker: 'Independent WebUI binding',
    summary:
      'Use upstream WebUI from .NET through a complete C-ABI binding and an ownership-safe managed API.',
    description:
      'CS-WebUI tracks unmodified upstream WebUI. CsWebUi.Native exposes the complete WebUI 2.5 C ABI, while CsWebUi adds deterministic managed ownership, UTF-8 conversion, error handling, and safer window and callback APIs.',
    releaseProduct: null,
    version: null,
    versionState: 'unassigned',
    availability: 'independent',
    releaseNotes: 'https://github.com/Runic-Artifex/cs-webui/releases',
    source: 'https://github.com/Runic-Artifex/cs-webui',
    bestFor: [
      'Direct upstream WebUI interop from .NET',
      'Applications that intentionally choose WebUI’s native runtime and protocol',
      'Low-level C-ABI access or an ownership-safe managed wrapper',
    ],
    boundaries: [
      'Tracks the WebUI 2.5 beta ABI and unmodified upstream native source',
      'Is maintained and released independently of the SDK release set',
      'Is not the implementation underneath Runic Artifex Desktop',
    ],
  },
  {
    slug: 'assets',
    guides: [
      {
        href: '/guides/assets/',
        label: 'Embed and serve assets',
      },
      {
        href: 'https://github.com/Runic-Artifex/sdk/tree/main/specs/assets',
        label: 'Asset specifications',
      },
    ],
    name: 'Runic Artifex Assets',
    shortName: 'Assets',
    mark: 'assets',
    kicker: 'Shared infrastructure',
    summary:
      'Package static assets once and serve the same validated manifest from embedded, development, browser, or server hosts.',
    description:
      'Runic Artifex Assets lets one validated asset manifest travel through embedded, development, browser, and server hosts. Safe paths, immutable manifests, portable standard-ZIP archives, development sources, and host adapters stay separate from the transport-neutral core.',
    ...releaseMetadata('assets'),
    source:
      'https://github.com/Runic-Artifex/sdk/tree/main/packages/dotnet/RunicArtifex.Assets',
    bestFor: [
      'Sharing static assets across hosts',
      'Deterministic embedded and development sources',
      'Portable, validated asset archives',
    ],
    boundaries: [
      'Core has no UI or web framework dependency',
      'Host delivery lives in owned adapters',
      'Archive format is documented separately from host behavior',
    ],
  },
  {
    slug: 'translations',
    guides: [
      {
        href: '/guides/translations/',
        label: 'Get started with Translations',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/quickstart-dotnet.md',
        label: '.NET quickstart',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/quickstart-vite.md',
        label: 'Vite and TypeScript quickstart',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/quickstart-sveltekit.md',
        label: 'SvelteKit quickstart',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/ramf2.md#document-messages',
        label: 'Document messages',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/libraries.md',
        label: 'Ship translations in a library',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/composition.md',
        label: 'Compose library and application catalogs',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/translators.md',
        label: 'Work with translators and translation tools',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/migrate-resx.md',
        label: 'Migrate from .resx',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/migrate-i18next.md',
        label: 'Migrate from i18next',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/main/docs/guides/translations/rax-views.md',
        label:
          'Translate a Runic Artifex Views app (Runic Artifex SDK 0.17 or later)',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/tree/main/docs/guides/translations',
        label: 'Translations guides',
      },
    ],
    name: 'Runic Artifex Translations',
    shortName: 'Translations',
    mark: 'translations',
    kicker: 'Localization',
    summary:
      'Turn a conventional MessageFormat 2 project into typed C# and tree-shakable TypeScript APIs.',
    description:
      'Runic Artifex Translations discovers one translations/rax.json project with locale-scoped MessageFormat 2 files. Its deterministic compiler generates identifier-safe message calls, locale metadata, request-local SSR support, typed C# and tree-shakable ESM while keeping its runtime ABI portable and NativeAOT-ready.',
    releaseProduct: null,
    version: '0.17.0',
    versionState: 'published',
    availability: 'independent',
    releaseNotes:
      'https://github.com/Runic-Artifex/translations/blob/v0.17.0/eng/release/notes/0.17.0.md',
    source: 'https://github.com/Runic-Artifex/translations',
    bestFor: [
      'Deterministic localization builds',
      'MessageFormat 2 authoring with generated m.message_id() calls',
      'Generated locale configuration and request-safe SSR',
      'Cross-language resource contracts',
      'Supported translation workspace tooling',
    ],
    boundaries: [
      'Independent of every UI framework',
      'The canonical protocol identifier is rax.translations/1',
      'The canonical .NET package family is RunicArtifex.Translations.*',
      'The desktop authoring experience and its releases belong to Runic Artifex Translations Editor',
    ],
    related: {
      href: 'products/translations-editor/',
      label: 'Explore the Translations Editor',
    },
  },
  {
    slug: 'translations-editor',
    guides: [
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/editor-v0.2.0/apps/translations-editor/docs/editor-distribution.md#download-and-install',
        label: 'Download and install',
      },
      {
        href: 'https://github.com/Runic-Artifex/translations/blob/editor-v0.2.0/apps/translations-editor/README.md',
        label: 'Editor usage and building from source',
      },
    ],
    name: 'Runic Artifex Translations Editor',
    shortName: 'Translations Editor',
    mark: 'translations',
    kicker: 'Translation authoring',
    summary:
      'Create, translate, review, and validate Runic Artifex Translations workspaces in a focused desktop editor.',
    description:
      'Runic Artifex Translations Editor opens the same rax.json and MessageFormat 2 files as the compiler. It gives translators a focused workspace for natural text, variables, variants, workflow status, and validation without defining a second authoring format.',
    releaseProduct: null,
    version: '0.2.0',
    versionState: 'published',
    availability: 'independent',
    releaseNotes:
      'https://github.com/Runic-Artifex/translations/releases/tag/editor-v0.2.0',
    downloads: {
      tag: 'editor-v<version>',
      prerelease: true,
      sdkVersion: '0.25.0',
      packages:
        'Linux x64 (deb, rpm, AppImage and tar.gz), macOS on Apple silicon (dmg) and Windows x64 (zip)',
      signed: false,
      installGuide:
        'https://github.com/Runic-Artifex/translations/blob/editor-v0.2.0/apps/translations-editor/docs/editor-distribution.md#download-and-install',
    },
    source:
      'https://github.com/Runic-Artifex/translations/tree/main/apps/translations-editor',
    bestFor: [
      'Translating and reviewing MessageFormat 2 projects visually',
      'Managing locales, message structure, variables, and plural variants',
      'Validating a workspace before application builds consume it',
    ],
    boundaries: [
      'Consumes Runic Artifex Translations packages as an ordinary downstream application',
      'Owns desktop UX and its own releases; the SDK packages do not include the Editor',
      'Does not own the compiler, schemas, runtime ABI, generators, or package releases',
    ],
    kind: 'application',
    related: {
      href: 'products/translations/',
      label: 'Explore Runic Artifex Translations',
    },
  },
  {
    slug: 'command-line',
    guides: [
      {
        href: '/guides/command-line/',
        label: 'Get started with Command Line',
      },
      {
        href: 'https://github.com/Runic-Artifex/command-line/blob/v0.16.0/README.md',
        label: 'Command Line repository README',
      },
      {
        href: 'https://github.com/Runic-Artifex/command-line/tree/v0.16.0/specs/command-line',
        label: 'Command Line specifications',
      },
    ],
    name: 'Runic Artifex Command Line',
    shortName: 'Command Line',
    mark: 'command-line',
    kicker: 'Command applications',
    summary:
      'Build reflection-free NativeAOT command applications with parser-neutral contracts and predictable human and machine output.',
    description:
      'Runic Artifex Command Line generates NativeAOT-ready commands from ordinary typed C# methods. Help, validation, completion, environment fallbacks and shared options work in standalone tools and hosted Runic Artifex applications. Add RunicArtifex.CommandLine.Spectre for styled help, progress and prompts; machine output remains structured and predictable.',
    releaseProduct: null,
    version: '0.16.0',
    versionState: 'published',
    availability: 'independent',
    releaseNotes:
      'https://github.com/Runic-Artifex/command-line/blob/v0.16.0/eng/release/notes/0.16.0.md',
    source: 'https://github.com/Runic-Artifex/command-line',
    bestFor: [
      'NativeAOT command applications',
      'Deterministic machine and human output',
      'The same command behavior in standalone tools and hosted applications',
      'Optional Spectre.Console help, progress and prompts',
    ],
    boundaries: [
      'The core has no Spectre.Console dependency; presentation is an optional package',
      'Parser-neutral abstractions are independently consumable',
    ],
  },
];

// Released products, the Translations Editor application included; the retired
// Flow keeps its archive page outside the lists.
export const activeProducts = products.filter(
  (product) => product.availability !== 'archived',
);

export function getProduct(slug: string) {
  return products.find((candidate) => candidate.slug === slug);
}
