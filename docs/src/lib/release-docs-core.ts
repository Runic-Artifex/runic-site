export type ReleaseVersion = {
  readonly state: 'published' | 'unpublished' | 'unassigned';
  readonly value: string | null;
};
export type InstallKind =
  | 'nuget-package'
  | 'dotnet-template'
  | 'dotnet-tool'
  | 'dotnet-tool-exec'
  | 'npm-package';
export type PublishedRelease = {
  readonly version: string;
  readonly url: string;
  readonly packages: readonly {
    readonly identity: string;
    readonly ecosystem: string;
    readonly product: string;
    readonly installKind: string;
    /** A package's own version when it differs from the release, such as
     * the prerelease `RunicArtifex.Application.Views.CsWebUi`. */
    readonly version?: string;
  }[];
};
// Display names of the component ids that eng/workspace.json assigns to packages.
const productLabels: Readonly<Record<string, string>> = {
  'administration-windows': 'Windows administration',
  application: 'Application',
  assets: 'Assets',
  desktop: 'Desktop',
  'linux-dbus': 'Linux D-Bus',
  platform: 'Platform',
  'platform-contracts': 'Platform contracts',
  spelling: 'Spell checking',
  svelte: 'Svelte',
  templates: 'Templates',
  'views-effect': 'Effect bindings',
  'views-translations': 'Runic Artifex text in English and German',
  vite: 'Vite plugin',
};
// Package IDs that the pinned SDK snapshot (sources/sdk) renamed after the
// active release, so each package ID is its namespace. The guides follow the
// snapshot; the catalog, package goals and API reference keep the published
// IDs until `bun run docs:release` and the API sync publish the new ones.
// Empty this map then.
export const snapshotPackageRenames: Readonly<Record<string, string>> = {};
export function productLabel(product: string) {
  return productLabels[product] ?? product;
}
export function versionLabel(version: ReleaseVersion | undefined) {
  return version?.value ?? 'Version unassigned';
}
export function availabilityLabel(version: ReleaseVersion | undefined) {
  return version?.state === 'published' ? 'Published' : 'Not published';
}
export function packageInstallCommand(entry: {
  readonly name: string;
  readonly installKind?: string;
  readonly version: ReleaseVersion | undefined;
}) {
  if (entry.version?.state !== 'published' || !entry.version.value)
    return undefined;
  switch (entry.installKind) {
    case 'nuget-package':
      return `dotnet add package ${entry.name} --version ${entry.version.value}`;
    case 'dotnet-template':
      return `dotnet new install ${entry.name}@${entry.version.value}`;
    case 'dotnet-tool':
      return `dotnet tool install --local ${entry.name} --version ${entry.version.value}`;
    case 'dotnet-tool-exec':
      return `dnx ${entry.name}@${entry.version.value}`;
    case 'npm-package':
      return `npm install --save-exact ${entry.name}@${entry.version.value}`;
  }
}
export function createReleaseDocs(release: PublishedRelease) {
  const version: ReleaseVersion = {
    state: 'published',
    value: release.version,
  };
  const catalogRows = release.packages.map((entry) => {
    const value = entry.version ?? release.version;
    return {
      name: entry.identity,
      registry: entry.ecosystem === 'nuget' ? 'NuGet' : 'npm',
      registryUrl:
        entry.ecosystem === 'nuget'
          ? `https://www.nuget.org/packages/${entry.identity}/${value}`
          : `https://www.npmjs.com/package/${entry.identity}/v/${value}`,
      productId: entry.product,
      product: productLabel(entry.product),
      installKind: entry.installKind,
      version:
        value === release.version
          ? version
          : ({ state: 'published', value } satisfies ReleaseVersion),
    };
  });
  return {
    catalogRows,
    activeVersionForProduct: (product: string) =>
      catalogRows.some((row) => row.productId === product)
        ? version
        : undefined,
  };
}
