import type { MarkName } from '#lib/brand/Mark.svelte';

export type Product = {
  slug: string;
  name: string;
  mark: MarkName;
  description: string;
  docs: string;
  source: string;
};

export type ProductGroup = {
  name: string;
  repository: string;
  summary: string;
  products: Product[];
};

const github = 'https://github.com/Runic-Artifex';
const docs = 'https://docs.runic-artifex.eu/products';

export const productGroups: ProductGroup[] = [
  {
    name: 'Runic Artifex SDK',
    repository: `${github}/sdk`,
    summary: 'Released together, usable apart.',
    products: [
      {
        slug: 'application',
        name: 'Runic Artifex Application',
        mark: 'application',
        description:
          'Declare Windows, Views and navigation over your .NET ViewModels. The build generates a typed TypeScript client for each View, and your frontend framework renders it.',
        docs: `${docs}/application/`,
        source: `${github}/sdk/tree/main/packages/dotnet/RunicArtifex.Application.Views`,
      },
      {
        slug: 'desktop',
        name: 'Runic Artifex Desktop',
        mark: 'desktop',
        description:
          'Open the frontend in a native window through WebView2, WKWebView or WebKitGTK, with file dialogs, notifications and other desktop services.',
        docs: `${docs}/desktop/`,
        source: `${github}/sdk/tree/main/packages/dotnet/RunicArtifex.Desktop`,
      },
      {
        slug: 'assets',
        name: 'Runic Artifex Assets',
        mark: 'assets',
        description:
          'Package static files into one validated manifest, then serve it embedded, from a development source or from a server.',
        docs: `${docs}/assets/`,
        source: `${github}/sdk/tree/main/packages/dotnet/RunicArtifex.Assets`,
      },
    ],
  },
  {
    name: 'Runic Artifex Translations',
    repository: `${github}/translations`,
    summary: 'Its own repository and release cycle.',
    products: [
      {
        slug: 'translations',
        name: 'Runic Artifex Translations',
        mark: 'translations',
        description:
          'Write messages in MessageFormat 2 and call them through generated, typed C# and TypeScript APIs. A desktop editor is included.',
        docs: `${docs}/translations/`,
        source: `${github}/translations/tree/main/packages/dotnet/RunicArtifex.Translations`,
      },
    ],
  },
  {
    name: 'Runic Artifex Command Line',
    repository: `${github}/command-line`,
    summary: 'Its own repository and release cycle.',
    products: [
      {
        slug: 'command-line',
        name: 'Runic Artifex Command Line',
        mark: 'command-line',
        description:
          'Turn typed C# methods into a NativeAOT command-line application with help, validation and shell completion.',
        docs: `${docs}/command-line/`,
        source: `${github}/command-line/tree/main/packages/dotnet/RunicArtifex.CommandLine`,
      },
    ],
  },
];

export const products: Product[] = productGroups.flatMap(
  (group) => group.products,
);
