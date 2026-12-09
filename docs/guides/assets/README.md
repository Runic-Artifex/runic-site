# Embed and serve assets

Runic Artifex Assets turns a frontend build, such as Vite's `dist` folder, into one
validated archive inside your .NET application, and serves it from ASP.NET Core
or a Runic Artifex Desktop window. Every file keeps its media type, length, SHA-256
digest, entity tag and cache policy, so both hosts answer the same request the
same way.

Use it when the application should ship as one executable instead of an
executable and a folder, or when an ASP.NET Core application serves a single
page application. Projects created with `dotnet new rax-app` do not need it:
they copy the built frontend to a `www` folder next to the executable. Since
SDK `0.11.0` such a Views project embeds its frontend with one build property
instead, `<RaxApplicationFrontendDelivery>Embedded</RaxApplicationFrontendDelivery>`:
the Views build packs what it would copy to `www/` with Runic Artifex Assets, and Runic Artifex
Desktop and WPF hosts, and since SDK `0.15.0` CS-WebUI, serve it without
application code. Do not also set `RaxAssetsDist` in such a project;
`RaxDesktopHostOptions.Assets` and, since SDK `0.15.0`,
`RaxCsWebUiHostOptions.Assets` serve an archive from elsewhere.

> This guide follows Runic Artifex SDK 0.11.0. The few differences in
> 0.6.0-preview.1 are marked where they occur.

Replace `<VERSION>` below with the current release from the
[package catalog](https://docs.runic-artifex.eu/packages/). The code below is quoted
from the package READMEs and checked against them.

## 1. Add the packages

```sh docs-test=commands
dotnet add package RunicArtifex.Assets --version <VERSION>
```

Add the adapter for the host that serves the files:

```sh docs-test=commands
dotnet add package RunicArtifex.Assets.AspNetCore --version <VERSION>
# or, for Runic Desktop windows:
dotnet add package RunicArtifex.Assets.Desktop --version <VERSION>
```

`RunicArtifex.Assets` has no UI or web framework dependency. Each adapter brings it
along.

## 2. Embed the frontend build

Build the frontend first, for example with `npm run build`, so its output
folder exists. Then point the .NET project at that folder:

```xml docs-test=readme:packages/dotnet/RunicArtifex.Assets/README.md
<PropertyGroup>
  <RaxAssetsDist>../Client.Web/dist</RaxAssetsDist>
</PropertyGroup>
```

`dotnet build` packs the folder into a canonical archive and embeds it as the
`RunicArtifex.Assets.StaticFiles` resource. The build skips packing when the files and
the project look unchanged by their timestamps, so after deleting a file from
the folder run a rebuild. The same files always produce the same bytes. Load it at
startup:

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Assets/README.md
using System.Reflection;
using RunicArtifex.Assets;

AssetArchiveSource assets = AssetArchive.ReadEmbedded(
    Assembly.GetExecutingAssembly());
```

Since SDK `0.15.0`, `ReadEmbedded` reads the archive's manifest and ZIP
directory and inflates each asset when it is first requested, so a large
frontend no longer delays startup: for a 6 MiB frontend the load takes 0.4
instead of 15.9 ms. It no longer checks the SHA-256 digests at run time,
because the archive is part of the assembly that holds the application's code
and the build checked it when it packed it. An asset that inflates to another
length, or whose ZIP entry is damaged, fails when it is opened;
`ValidateAsync()` checks every digest on demand. `AssetArchive.Read` and
`ReadAsync`, for an archive file loaded at run time, still check every asset
before they return.

| Property                        | Use                                                                                                                                                            |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RaxAssetsDist`                 | Folder to pack and embed.                                                                                                                                      |
| `RaxAssetsEntryPoint`           | Entry document inside the folder. Defaults to `index.html`.                                                                                                    |
| `RaxAssetsDistExclude`          | Paths to leave out, separated by semicolons. Defaults to `rax-assets.zip`; setting it replaces the default, so list that file again if the folder contains it. |
| `RaxAssetsDefaultExcludes`      | Since 0.11.0, `true` by default: `.git` directories and files whose names start with `.env` are never packed. Set `false` to pack them.                        |
| `RaxAssetsEmbeddedArchive`      | Embed an archive that was packed in a separate step (see below) instead of `RaxAssetsDist`.                                                                    |
| `RaxAssetsEmbeddedResourceName` | Resource name, if not `RunicArtifex.Assets.StaticFiles`. Pass the same name to `ReadEmbedded`.                                                                 |

Hashed file names, such as Vite's `index-Cf3tzbYH.js`, are cached as immutable.
Every other file, including `index.html`, is revalidated with its entity tag.
A packed source map (`*.map`) is build warning `RAXAS1005` since 0.11.0;
`<NoWarn>$(NoWarn);RAXAS1005</NoWarn>` silences it.

## 3. Serve it from ASP.NET Core

Map the source in `Program.cs`:

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Assets.AspNetCore/README.md
AssetArchiveSource assets = AssetArchive.ReadEmbedded(
    Assembly.GetExecutingAssembly());

app.MapRaxAssetSource(assets);
app.Run();
```

The endpoint serves every file at its path, the entry point at `/`, and the
entry point for missing paths without a file extension, such as
`/settings/profile`, so client-side routes survive a reload. It answers only
`GET` and `HEAD`, supports conditional and range requests, and runs after the
application's own endpoints.

Because unknown extensionless paths return the entry point, an application that
also serves an API should mount the assets under a prefix and build the
frontend with the same absolute base (Vite's `base: "/ui/"`):

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Assets.AspNetCore/README.md
app.MapRaxAssetSource(assets, "ui");
```

or serve exact paths only:

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Assets.AspNetCore/README.md
app.MapRaxAssetSource(assets, routing: new AssetRoutingOptions
{
    ServeEntryPointAtRoot = false,
    EnableSinglePageApplicationFallback = false,
});
```

Since 0.11.0, `AssetRoutingOptions.ContentSecurityPolicy` sends a policy with
every HTML asset (the archive carries none, because only the application knows
its origins). A minimal-API handler can return
`RaxAssetResults.Asset(assets, path)`, and `RaxAssetFileProvider` exposes a
source as an `IFileProvider` for `UseStaticFiles` and other file provider
consumers; the
[ASP.NET Core adapter README](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Assets.AspNetCore/README.md#content-security-policy)
shows both.

In 0.6.0-preview.1 `MapRaxAssetSource` serves exact manifest paths only, so
the entry point is at `/index.html` and there is no `AssetRoutingOptions`.

## 4. Serve it in a Runic Artifex Desktop window

Pass the adapter's content handler as the surface content:

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Assets.Desktop/README.md
AssetArchiveSource assets = AssetArchive.ReadEmbedded(Assembly.GetExecutingAssembly());
await using var host = await DesktopHost.StartAsync();
await using var surface = await host.CreateSurfaceAsync(new DesktopSurfaceOptions
{
    Content = new DesktopContent.Handler(assets.ToDesktopContentHandler()),
});
```

Paths resolve exactly as in ASP.NET Core, so one archive behaves the same on
both hosts. Pass `AssetRoutingOptions` to `ToDesktopContentHandler` to change
the rules.

In 0.6.0-preview.1 set `ContentHandler = assets.ToDesktopContentHandler()`
instead of `Content`. There, `ToDesktopContentHandler` extends `IAssetSource`
and takes `DesktopAssetOptions? options`; in 0.7 and 0.8 it extends
`IAssetSnapshotSource`, and since 0.9.0 the single source interface
`IAssetSource`, with `AssetRoutingOptions? routing`.

### Serve one folder of an archive

Since SDK `0.15.0`, `Subdirectory` presents one folder of a source as a
frontend of its own, for an archive that holds several frontends, each built
into its own folder with its own `index.html`, such as a main window's and a
settings window's:

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Assets/README.md
AssetArchiveSource archive = AssetArchive.ReadEmbedded(typeof(Program).Assembly, "Frontends.rax-assets");
IAssetSource main = archive.Subdirectory("main");
IAssetSource settings = archive.Subdirectory("settings");
```

Its paths are relative to the folder, and its entry point is the folder's
`index.html` or the `entryPoint` argument. Creating the view throws
`DirectoryNotFoundException` for a folder without assets and
`FileNotFoundException` for one without its entry point. Pass it to the
`Assets` option of any Runic Artifex Views host, or to `ToDesktopContentHandler`.

## 5. Pack in a separate step

Most applications let `dotnet build` pack the folder. Run the packer yourself
when the archive is produced in a separate step: a CI job that builds the
frontend once for several .NET builds, an application that loads an archive
file at run time, or to inspect exactly what the build would embed. Since SDK
`0.11.0` the packer is also the `dotnet rax assets pack` command, with the
same arguments, exit codes and JSON payload:

```sh docs-test=readme:tools/RunicArtifex.Assets.Packer/README.md
dotnet rax assets pack Client.Web/dist artifacts/app.rax-assets --trusted-generated-output
```

The packer itself ships inside the `RunicArtifex.Assets` package, so builds do not
need `dotnet rax`:

```sh docs-test=readme:tools/RunicArtifex.Assets.Packer/README.md
packer="$HOME/.nuget/packages/runicartifex.assets/<VERSION>/tools/net10.0/RunicArtifex.Assets.Packer.dll"
dotnet "$packer" Client.Web/dist artifacts/app.rax-assets --trusted-generated-output
```

Embed the result with `RaxAssetsEmbeddedArchive`, or open the file at run time
with `AssetArchive.Read` or, since 0.11.0, `AssetArchive.ReadAsync`. Since SDK
`0.15.0`, the packer reads back every archive it writes and checks each asset
against its digest, and the build checks a `RaxAssetsEmbeddedArchive` with
`RunicArtifex.Assets.Packer verify <archive>` before it embeds it. Both
packers leave out `.git` and `.env*` unless you pass `--no-default-excludes`.
From .NET code, `AssetArchive.WriteTrustedDirectoryAsync` packs your own build
output on Linux, Windows and macOS, with `AssetArchiveDirectoryOptions` for the
entry point and exclusions. The
[packer README](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/tools/RunicArtifex.Assets.Packer/README.md)
lists its options, JSON output and exit codes.

### Trusted generated output

Without `--trusted-generated-output`, the packer opens every file and folder
through pinned Linux handles, so a file swapped for a symbolic link while it
runs cannot redirect it outside the source folder. That mode requires Linux.

With `--trusted-generated-output` the packer uses ordinary file APIs and works
on Linux, Windows and macOS. It still rejects symbolic links and reparse points
it sees, but assumes that nothing changes the folder while it runs. Use it for
output of your own build or CI job that no other process can write to; the
`dotnet build` integration always uses it for that reason. Leave it off on Linux
when a less trusted process can write to the folder, such as a shared upload
directory.

## Troubleshooting

- **`RAXAS2002`: `The RaxAssetsDist directory '...' does not exist.`** The frontend was not
  built before `dotnet build`. Build it first, or make the build depend on it.
- **`RAXAS2001`: `Set either RaxAssetsDist or RaxAssetsEmbeddedArchive, not both.`**
  Choose one source for the embedded archive.
- **`Entry point '...' does not exist below '...' or was excluded.`** (`RAXAS1002`,
  packer exit code `1`) Set `RaxAssetsEntryPoint` or `--entry-point` to a file in the
  folder that is not excluded.
- **`Directory archive compilation requires Linux handle-pinned traversal.`**
  (`RAXAS1004`, packer exit code `1`) Without `--trusted-generated-output` the packer runs
  only on Linux. Pass the option for your own build output on Windows and macOS.
- **`RAXAS2006`: the archive that `RaxAssetsEmbeddedArchive` names failed the
  packer's check.** Since SDK `0.15.0` the build verifies the archive before
  embedding it; the packer's `RAXAS1007` error above it in the build output has
  the reason. Pack the archive again from its source, or correct the path.
- **A request for `/` or a client route returns `404` on 0.6.0-preview.1.**
  0.6 serves exact paths only; request `/index.html` or upgrade.

## Reference

- [`RunicArtifex.Assets`](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Assets/README.md):
  explicit embedded resources, the development directory source,
  validation and inspection.
- [`RunicArtifex.Assets.AspNetCore`](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Assets.AspNetCore/README.md)
  and [`RunicArtifex.Assets.Desktop`](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Assets.Desktop/README.md):
  HTTP behavior and routing.
- [Archive format](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/specs/assets/archive-v1.md)
  and the [framework-neutral asset boundary](adr/0013-framework-neutral-asset-boundary.md).
