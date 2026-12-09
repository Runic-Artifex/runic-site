# Troubleshooting and diagnostic IDs

Runic tools and build steps report problems with a diagnostic ID, such as
`RAXBRIDGE016` or `RAXTR0011`. The message says what is wrong, and most of them
link to the entry for the ID at the release tag of the package that reported
it. This page tells you which product owns an ID and where to start when
something fails without one.

## Find the reference for an ID

| Prefix                                      | Reported by                                                                                                                               | Reference                                                                                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `RAXBRIDGE`                               | The bridge code generator and the Views build targets, during `dotnet build`; since SDK `0.20.0` also the Views analyzers, while you type | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#bridge-code-generator)                     |
| `RAXTOOL`, `RAXDEV`, `RAXSIZE`, `RAXPKG` | `dotnet rax` commands, such as `dev`, `doctor`, `size` and `package`                                                                    | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#dotnet-runic)                              |
| `RAS`                                       | The asset packer and the RunicArtifex.Assets build targets                                                                                       | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#asset-packer)                              |
| `RAXDESK`                                 | The Runic Desktop build targets                                                                                                           | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#runic-desktop-build)                       |
| `RAXCREATE`                                   | `dnx RunicArtifex.Create`                                                                                                                        | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#runiccreate)                               |
| `RAXPA`, `RAXEL`                        | The privileged-action build targets of RunicArtifex.Platform and its platform packages                                                           | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#privileged-actions)                        |
| `RAXPLAT`                                 | The RunicArtifex.Platform analyzers, such as the swapped menu item strings of `RAXPLAT001`, while you type and in a build                      | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#runicplatform-analyzers)                   |
| `RAXNAV`                                  | The RunicArtifex.Navigation ReactiveUI build targets                                                                                             | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#navigation-reactiveui-build)               |
| `RAXDBUS`                                 | The D-Bus source generator                                                                                                                | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#d-bus-source-generator)                    |
| `RAXVITE`                                    | `@runic-artifex/vite-plugin-rax`                                                                                                        | [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#vite-plugin)                               |
| `RUNICDESK1xx`, `RAXASSETS`               | Retired experimental-API IDs, such as the native server's `RAXDESK102` until SDK `0.15.0`; remove their suppressions                    | [Experimental APIs](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/experimental.md)                                        |
| `RAXCLI`                                      | Runic Command Line and any tool built on it, including `dotnet rax`                                                                     | [Command Line diagnostics](https://github.com/Runic-Artifex/runic-cli-sdk/blob/v0.15.0/docs/guides/command-line/diagnostics.md)          |
| `RAXTR`                                       | The Translations compiler, in the build, the tool and the editors, and `rax-translations support`                                       | [Translations diagnostics](https://github.com/Runic-Artifex/runic-translations-sdk/blob/v0.16.0/docs/guides/translations/diagnostics.md) |

The links above are for SDK `0.24.0`, Command Line `0.15.0`
and Translations `0.16.0`. For another release, change the tag in the
address. `dotnet rax` reports a few `RAXCLI8xxx` codes of its own; the SDK
diagnostics list them.

## First steps

- **An app or its build fails.** Run `dotnet rax doctor` in the project
  folder. It checks the .NET SDK, the JavaScript runtime and package manager,
  the lock file and that every Runic package belongs to one release. Add
  `--runtime <rid>` on the machine that publishes to check a publish target too;
  see [shipping](desktop/shipping.md). Since SDK `0.11.0` it also warns, without
  failing, when the frontend's `@runic-artifex/views` is from another release
  than `RunicArtifex.Application.Views` (`views-package-versions`; reinstall the
  frontend packages) and when `ApplicationId` is not a reverse-DNS name that
  every package format accepts (`application-id`).
- **A command-line tool reports `RAXCLI5000`.** The command failed
  unexpectedly, and the exception is hidden. For a tool built on Runic Command
  Line, set `RAX_COMMANDLINE_DEBUG=1` and run it again to see the exception
  on stderr. `dotnet rax` always prints it.
- **A translated description shows English.** Its `DescriptionKey` did not
  resolve. Set `RAX_COMMANDLINE_DEBUG=1` to list each one as an `RAXCLI0023`
  warning; see [translate a CLI](command-line/README.md#translate-a-cli).
- **The bridge or the frontend build fails.** `RAXBRIDGE016` reports a
  frontend install or build command that failed; its own output, printed
  above the error, names the cause. `RAXBRIDGE022` means that
  `dotnet publish --no-build` found no Bridge code from an earlier build:
  build first with the same configuration, target framework and `PublishAot`.
  Since SDK `0.10.0`, `RAXBRIDGE026` means the frontend declares
  dependencies but has no lock file for its package manager: commit the lock
  file, or set `RaxApplicationFrontendAllowUnlockedInstall=true`.
- **A build fails after updating to SDK `0.11.0`.** Code that compiled against
  `0.10.0` compiles unchanged, but three new warnings fail a build with
  `TreatWarningsAsErrors`: `RAXNAV002` (the project references both
  navigation ReactiveUI adapters; keep one), `RAXBRIDGE029`
  (`RaxApplicationFrontendPackageManager` is not `npm`, `pnpm` or `bun`) and
  `RAXDBUS013` (a `Deprecated` or proxy `NoReply` annotation that generated
  D-Bus code does not carry out). Fix the cause, or accept the warning for the
  project. TypeScript projects need TypeScript 5.2 or later for the
  regenerated `.d.ts` files.
- **Packaging for macOS fails after updating to SDK `0.12.0`.** Runic supports
  macOS on Apple silicon only: `dotnet rax package` refuses `osx-x64` and a
  universal bundle (`--runtime osx-arm64,osx-x64`) with `RAXPKG1004`, and
  `dotnet rax doctor --runtime osx-x64` fails `target-rid`; publish for
  `osx-arm64`. `RAXPKG1006` names an override that lacks a field it needs: a
  `macos/Info.plist` without `{{UsageDescriptions}}` while the project sets a
  camera or microphone usage description, or a `macos/entitlements.plist`
  without `{{Entitlements}}` that lacks a key the App Sandbox needs. See
  [shipping](desktop/shipping.md).
- **`dotnet run` on macOS starts a different process.** Since SDK `0.12.0`,
  `dotnet run`, `dotnet watch` and `dotnet rax dev` start the application
  from a signed development bundle in `obj/`, so notifications, login startup
  and open registration work. Set
  `<RaxMacDevelopmentBundle>false</RaxMacDevelopmentBundle>` to run the
  build output as before.
- **A macOS application quits differently or opens windows elsewhere.** Since
  SDK `0.12.0`, every quit, also from the Dock or a logout and with no window
  open, asks `ConfirmQuitAsync` and the close guards and cancels
  `ShutdownRequested`; an application that keeps running without a window sets
  `HandlesShutdownWithoutWindow`. Window positions are points from the
  primary screen's top-left corner; positions the application computes itself
  need flipping. See [windows on macOS](desktop-services.md#windows-on-macos).
- **A page's calls fail with a `protocol` diagnostic after updating to SDK
  `0.13.0`.** Views protocol 4 is a strict version: a cached `0.12` page and a
  `0.13` host, or a `0.13` page and a `0.12` host, do not connect, and .NET logs
  `BridgeProtocolMismatch` (event 1018). Update every Runic NuGet and npm
  package to `0.13.0` together, rebuild so the generated clients, bridges and
  mocks are regenerated, replace copies of `rax-desktop-views.js` or
  `rax-cswebui.js` kept outside the web content, and reload open pages. An
  operation started under `0.12` and recovered after the upgrade is `unknown`.
  See the
  [migration guide](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/migration-1.0.md#from-012-to-013).
- **A script sees exit code 1 where it expected 2.** Since SDK `0.14.0` the
  SDK tools run on Runic Command Line `0.11.0`: a failure on what a command
  found, such as a missing project (`RAXDEV1002`), exits 1, and 2 means that
  the command line itself is wrong. See
  [exit codes and JSON output](#exit-codes-and-json-output).
- **Field edits are kept with an error instead of disappearing.** Since SDK
  `0.14.0`, `useTextField`, `injectTextField` and `createTextFieldController`
  read checked-write receipts: a `rejected` or `conflict` write keeps the
  draft and sets `error`. Before, such a write dropped the draft silently. See
  [forms and validation](application/guides/forms-and-validation.md).
- **Subscribers see fewer states, or a test reads an older `snapshot`.** Since
  SDK `0.14.0`, the client notifies subscribers once per animation frame with
  the newest state. Await the call whose result you need, or read the state in
  `subscribe`; see [testing frontends](application/guides/frontend-testing.md).
- **A route stays open after its component unmounted.** Since SDK `0.14.0`,
  bindings keep a client for `keepAlive` milliseconds (2000 by default) so a
  component that mounts again takes it over. Pass `keepAlive: 0` where the
  route must close at once.
- **A test request waits 5 seconds and then answers `no-hello`.** Since SDK
  `0.14.0`, requests that arrive before the connection's `hello` are held for
  up to 5 seconds. Send the `hello` first, or advance a fake clock.
- **A CS-WebUI page no longer shows "Connection with the backend is lost".**
  Since SDK `0.14.0`, `rax-cswebui.js` installs a WebUI event callback, and
  WebUI shows its banner only without one. Show the connection state yourself,
  for example from `useBridgeConnection()`.
- **The build warns `RAXBRIDGE033`.** Since SDK `0.14.0`, the build warns
  when the .NET SDK is older than 10.0.403 or a Bun frontend is built with a
  Bun older than 1.4.4, the versions `dotnet rax doctor` requires. Under Nix
  this includes nixpkgs' SDK 10.0.401 and Bun 1.4.2 until nixpkgs updates
  them; add the code to `NoWarn` meanwhile.
- **A build fails with `CS0619` naming a replacement.** Since SDK `0.14.0`,
  types removed in 0.9 or 0.13 fail with an error that names their
  replacement; see the
  [migration guide](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/migration-1.0.md#removed-types).
- **A Runic Desktop build fails with `RAXDESK004` after updating to SDK
  `0.15.0`.** `RunicArtifex.Desktop` no longer carries a presentation server or
  references ASP.NET Core. Add `RunicArtifex.Desktop.NativeServer` or, for an
  application that uses ASP.NET Core itself, `RunicArtifex.Desktop.Kestrel` to the
  executable, at the same version; an executable that opens no window sets
  `RaxDesktopServer` to `None`. `RAXDESK003` reports another value of
  `RaxDesktopServer`. Code that compiled against ASP.NET Core or
  `Microsoft.Extensions.Hosting` types through `RunicArtifex.Desktop` gets them from
  `RunicArtifex.Desktop.Kestrel`. See
  [the presentation server](desktop/host-selection.md#presentation-server).
- **A NativeAOT publish fails with `RAXDESK005`.** The native server's
  static library, `RunicArtifex.Desktop.NativeServer.Static.<rid>`, is restored only
  for a runtime-specific restore. Publish with `-r <rid>` for a runtime
  identifier the package supports.
- **The first window fails with `native-server-unavailable`.** The native
  server has no library for the runtime identifier, or a library from
  `RaxDesktopNativeServerLibraryDirectory` or Nix's `runicArtifexServer` comes from
  another release; its native interface is version 2 since SDK `0.15.0` and
  version 3 since `0.16.0`, and `RunicArtifex.Desktop` accepts only the library of
  its own release. Build a library of your own from the same release.
- **`IConfiguration` or `IHostEnvironment` cannot be resolved on the native
  server.** `DesktopHostOptions.ConfigureServices` receives a plain service
  collection with logging there, not the ASP.NET Core host's services.
  Register what the application needs, or keep `RunicArtifex.Desktop.Kestrel`.
- **A `switch` over `BridgeConnectionState` no longer compiles.** Since SDK
  `0.15.0` the state has a fifth value, `"closed"`: the application closed the
  window. Handle it, for example with "The application closed this window.",
  as the template does.
- **A command ran on the page but nothing happened.** Since SDK `0.15.0`, .NET
  answers a `[RaxPresentationScoped]` command from an earlier presentation
  `superseded` without running it, and the call resolves without an error. The
  development client lists such calls on the dock's (the Vite DevTools dock's)
  **Superseded commands** card and in the timeline of `/__rax/state`. See
  [commands scoped to their page](application/guides/pages-and-navigation.md#commands-scoped-to-their-page).
- **`vite.config.ts` fails to load: `raxDevSession` is not exported.** SDK
  `0.15.0` removed `raxDevSession()`, deprecated in `0.14.0`. A SvelteKit
  frontend uses `runic({ html: false })` and imports
  `@runic-artifex/vite-plugin-rax/client` from `src/hooks.client.ts`.
- **A Windows window shows `Loading…` first.** Since SDK `0.15.0`, a WebView2
  window that is not ready within 1.5 seconds appears with a loading surface,
  and the page follows. This is usual after a WebView2 runtime or Windows
  update. UI automation waits for the page's document or title, not only the
  window. See
  [the early first window](desktop/host-selection.md#the-early-first-window-on-windows).
- **A check for the exact type `DesktopException` misses a failed browser
  fallback.** Since SDK `0.15.0`, a chain of
  presentations that all failed throws `DesktopPresentationException`, a
  `DesktopException` with the same `Code` and `Category`, whose `Attempts`
  list each failure; the browser's exception is its `InnerException`.
- **A CS-WebUI build has no `www/` folder.** Since SDK `0.15.0`, a CS-WebUI
  project with `RaxApplicationFrontendDelivery=Embedded` embeds its frontend
  and no longer warns `RAXBRIDGE030`. Remove the property to keep `www/`.
- **A build fails with `RAXAS2006`.** Since SDK `0.15.0` the build checks the
  archive that `RaxAssetsEmbeddedArchive` names before it embeds it; the
  packer's `RAXAS1007` above it gives the reason. Pack the archive again.
- **A publish with `-p:PublishReadyToRun=true` failed with `NETSDK1191`.**
  Fixed in SDK `0.15.0`; remove a workaround that passed the property to the
  application project only. The same error for `-p:PublishSingleFile=true` is
  fixed in SDK `0.22.0`.
- **`FileNotFoundException` for a `RunicArtifex.Platform` assembly after
  `dotnet publish -r <rid>`.** Since SDK `0.22.0` such a publish ships only its
  own operating system's platform assemblies, and code of your own calls
  another operating system's API from a method that also runs on this one. Move
  the call into a method that only that operating system runs, or set
  `RaxPublishAllPlatformAssemblies`; see
  [shipping](desktop/shipping.md#choose-the-publish-mode).
- **A window fails with `presentation-server-unavailable` and the build warns
  `RAXDESK007`.** Since SDK `0.22.0`, `RaxDesktopServer=None` turns the
  presentation server off even with a referenced server package. Remove the
  property to use that server.
- **`dotnet rax doctor` failed `package-manager` with the npm of Node 24 or 26.** Since SDK `0.22.0` it accepts npm 11.12.1 or a later npm 11 with a
  warning that names the certified npm 12.2.0
  (`npm install --global npm@12.2.0`).
- **Code that handled `AdministrationErrorCategory.Unavailable` or
  `NativeFailure` misses failures.** Since SDK `0.15.0`, a missing component
  is `NotInstalled`, missing accounts and groups are `NotFound`, a timeout is
  `Unavailable`, and service state conflicts are `Conflict`; see
  [Windows administration](desktop-services.md#windows-administration).
- **A build fails with a new `RAXBRIDGE` error after updating to SDK
  `0.16.0`.** They concern the new members: `RAXBRIDGE035` (a `ViewRequest`
  or `ViewQuestion` member that is not a get-only property), `RAXBRIDGE050`
  to `RAXBRIDGE053` (row editors and rows that cannot be copied),
  `RAXBRIDGE060` (a query collection), `RAXBRIDGE065` (a `RaxBlob`
  command input; take a `RaxUpload`) and `RAXBRIDGE070`/`071` (region
  collections). See the
  [SDK diagnostics](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#runicbridge035).
- **The page loads but its Views never connect after updating to SDK
  `0.23.0`, and the build warns `RAXBRIDGE019`.** The page loads
  `rax-desktop-views.js` or `rax-cswebui.js`, which 0.23 removed. Load
  `<script src="rax-views.js"></script>` after `webui.js`. A project that
  references more than one host sets `RaxApplicationHost`. A `www/` folder
  of an earlier build keeps the old copy until `dotnet clean`.
- **`@runic-artifex/views/experimental` has no `onBridgeDraining`.** 0.23
  removed the re-export; import it from `@runic-artifex/views`.
- **`CS0246` for `RaxBridgeJsonIgnoreAttribute`, `IBridgeArguments`,
  `RaxReactiveSchedulerProvider` or another type removed in 0.9 or 0.13.**
  0.23 removed their error tombstones; the
  [migration guide](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/migration-1.0.md#removed-types)
  names the replacements.
- **`RAXICON001` to `RAXICON003`.** Since 0.23 the build derives the
  Windows and macOS icons from `icons/icon.png`; replace an icon that is not a
  square PNG of at least 256 px, or set
  `RaxApplicationIconGenerationEnabled=false`. See
  [the application icon](desktop/shipping.md#the-application-icon).
- **A CS-WebUI page's requests are answered `no-hello`.** Since SDK `0.16.0`
  a request names its page's session (`request-session/1`), and the host
  answers a request of another session `no-hello`, logged as event 1019. A
  copy of `rax-cswebui.js` outside `www/` or a hand-written client from an
  earlier release sends no session: replace it with the `0.16` copy. See
  [who is connected](application/samples/cross-window.md#who-is-connected).
- **A .NET interaction handler or fallback no longer runs.** Since SDK
  `0.16.0`, a page with a handler mounted answers questions asked by a
  command on another route of the window or by a menu-bar command. Keep the
  .NET answer for when no page is mounted. See
  [ask the page and await its answer](application/samples/prompts.md#ask-the-page-and-await-its-answer).
- **A timer or background task no longer asks the page.** Since SDK
  `0.16.0` a page's command identity ends with the command, and
  `RaxInteractionInvocation.Current` is `null` in work that outlives it.
  Enter `RaxInteractionInvocation.EnterWindow(viewModel)` for long-lived
  work that should ask the window's page.
- **A view request never reaches the page.** A `Drop` request with no single
  presentation to deliver to is dropped and logged at `Debug` as event 1120
  `ViewRequestDropped`; mount the handler first, or declare `NextMounted` or
  `Broadcast`. See [ask the page to act](application/samples/prompts.md#ask-the-page-to-act).
- **A number or date field shows `2,5` or is empty in a native input.** Since
  SDK `0.16.0`, once the application sets `IRaxWindowLocale`, number, date
  and time fields without their own `locale` use the window's locale. A field
  bound to `<input type="number">` or `type="date"` takes `locale: null`;
  `bindField` does that itself. See
  [locale-aware fields](application/guides/forms-and-validation.md#locale-aware-fields).
- **A field reports `invalid-text` for text that used to pass.** Since SDK
  `0.16.0`, empty text in a non-nullable `decimal`, date or time member and
  number text such as `0x10` or `0b1` are `invalid-text`; `time` text is
  `10:30` rather than `10:30:00`. See
  [upgrading from 0.15](application/guides/forms-and-validation.md#upgrading-from-015).
- **A departure guard runs later than before.** With a `0.16` page and host
  the window first asks its pages to write their drafts (`field-flush/1`) and
  waits up to 1 second; an unanswered flush is logged at `Debug` as event 1140.
- **Blobs or uploads don't load in a CS-WebUI window.** Since SDK `0.16.0`
  each CS-WebUI window serves them from a loopback endpoint of its own, on
  another origin than the page. A page `Content-Security-Policy` allows
  `http://localhost:*` for `img-src`, `media-src` and `connect-src`. Event
  1207 means the endpoint could not start. See
  [blobs and uploads](application/samples/files.md#blobs-and-uploads).
- **The page's navigation calls fail with a `failed` BridgeError.**
  `navigateBack()`, `openNavigationPath()` and `installNavigationPath()` need
  a host that lists `navigation-path/1`, which `0.15` hosts don't; update the
  NuGet packages with the npm packages. See
  [Back and the URL](application/guides/pages-and-navigation.md#back-and-the-url).
- **Recent documents appear in Explorer, the Jump List or a Linux file
  chooser.** Since SDK `0.16.0`, `DesktopHost.AddRecentDocumentAsync`
  (`NoteRecentDocumentAsync` before `0.21.0`) adds to
  them on Windows and Linux too, not only on macOS. See
  [recent documents](desktop-services.md#recent-documents).
- **Power events report `Unavailable` in a Flatpak.** The sandbox needs
  `--system-talk-name` for `org.freedesktop.login1`, `org.freedesktop.UPower`
  and `org.freedesktop.UPower.PowerProfiles`. CS-WebUI and serve-only always
  report `Unavailable`. See
  [power and session events](desktop-services.md#power-and-session-events).
- **A serve-only test harness rejects a `RAX_APPLICATION_WINDOW=` line.**
  Since SDK `0.16.0`, Runic Desktop and CS-WebUI follow each
  `RAX_APPLICATION_URL=` line with `RAX_APPLICATION_WINDOW=<url> <Window
type>`. Accept it, or use `RaxServeOnlyApplication.Urls`; see
  [every Window in serve-only tests](application/guides/frontend-testing.md#every-window-in-serve-only-tests).
- **Stored or compared `TimeSpan` text changed.** Since SDK `0.13.0`, a
  `TimeSpan` travels as an ISO 8601 duration, such as `"P1DT2H3M4.5S"`, not
  `"1.02:03:04.5000000"`; update code that parses or stores the text.
- **`vite dev` warns `stale-input`.** The development client of
  `@runic-artifex/vite-plugin-rax` warns once per field when script sets a
  focused `<input>` or `<textarea>` back to an earlier value while a Bridge
  request is in flight, the sign of a command per key or a copy of the state.
  Bind the field with the field API (`useField`, `injectField`, `bindField`;
  see [forms and validation](application/guides/forms-and-validation.md)), or
  turn the warning off with `runic({ staleInputWarning: false })`. It is a heuristic: an
  autocomplete library can trigger it too.
- **Linux windows mark spelling, or a language is not checked.** Since SDK
  `0.13.0`, GTK windows check `spellcheck` fields by default; set
  `DesktopWindowOptions.SpellChecking = false` for the earlier behaviour. A
  language of `DesktopHostOptions.SpellCheckingLanguages` without an installed
  dictionary reports `spell-checking-dictionary-missing`. See
  [spell checking](desktop-services.md#spell-checking).
- **A save reports `ResourceBusy` on Windows.** Since SDK `0.12.0`, a file that
  another program holds open without delete sharing is
  `NotCommitted(ResourceBusy)`, not `CommitUnknown(IOError)`: the file was not
  replaced, so try again later.
- **`dotnet rax dev` fails with `RAXDEV1007`.** Since SDK `0.11.0`, `dev`
  waits until the development server confirms its session. With `runic()` in
  the Vite configuration, update `@runic-artifex/vite-plugin-rax` to the
  release of `dotnet rax`; an Angular frontend that declares the plugin
  needs `raxDevSessionProxy()` in its `proxyConfig`, and a SvelteKit
  frontend uses `runic({ html: false })` (since SDK `0.14.0`; `raxDevSession()`
  before, which SDK `0.15.0` removed). See
  [`RAXDEV1007`](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/diagnostics.md#rappdev1007).
- **A page fails in the published application but works in `dev`.** Since SDK
  `0.11.0`, new projects send a Content-Security-Policy without
  `'unsafe-eval'` outside `Development`
  (`RaxDesktopHostOptions.ContentSecurityPolicy` in `Program.cs`), and the
  web view's console reports the violation. A page dependency that evaluates
  strings (`eval`, `new Function`) needs `'unsafe-eval'` back, and so do
  `DesktopSurface.ExecuteJavaScriptAsync` and CS-WebUI's `RunJavaScript`. The
  Views Bridge itself no longer needs it. Development servers are not covered
  by the template's policy.
- **The menu bar appears, moves or is missing.** Since SDK `0.11.0`, a
  declared menu bar is shown in Windows and GTK windows and can move into the
  Linux global menu. `MenuBarPresentation` `Page` or `None`, or
  `LinuxDesktopOptions.GlobalMenu = false`, keep the old look. A Flatpak
  without `--talk-name=com.canonical.AppMenu.Registrar` keeps the bar in the
  window and reports `global-menu-permission`; since SDK `0.12.0` the manifests
  of the template and `dotnet rax package` grant it, but a hand-written one
  still needs it; `global-menu-failed`,
  `menu-bar-failed`, `menu-bar-page-native`, `menu-radio-checked` and
  `menu-title-invalid` name other causes. See
  [menus](desktop-services.md#menus).
- **A CS-WebUI page receives no state after updating.** Since SDK `0.11.0`
  the host sends state as data; update any copy of `rax-cswebui.js` that
  the application keeps outside `www/`.
- **Remote WMI fails with an IP address.** Since SDK `0.11.0`, remote WMI
  authenticates the server with Kerberos and has no NTLM fallback: name the
  server by its DNS or NetBIOS name.

## Exit codes and JSON output

Since SDK `0.10.0` the SDK tools (`dotnet rax`, `dnx RunicArtifex.Create` and the
asset packer) run on Runic Command Line, `0.11.0` since SDK `0.14.0`, and share
its exit codes: 0 for
success, 1 when the command failed or something it needs is unavailable, 2
when the command line itself is wrong, 3 for internal or host failures and 130
when cancelled. Since SDK `0.14.0`, a project, file or tool that the command
found missing or invalid exits 1, as a failed build already did; under SDK
`0.13.0` these exited 2:

| Code           | Failure                                                                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| `RAXDEV1002`  | The project does not exist, is not a `.csproj`, or the directory has none or several                     |
| `RAXDEV1003`  | MSBuild could not evaluate the project (`dev`, `doctor`)                                                 |
| `RAXDEV1004`  | A required program could not be started                                                                  |
| `RAXDEV1005`  | The project is not a Views Window project or its frontend configuration is invalid                       |
| `RAXDEV1006`  | The Window rebuild after a C# edit failed (`dev`)                                                        |
| `RAXDEV1008`  | `--no-restore` without installed frontend packages                                                       |
| `RAXDEV1009`  | A Window entry page does not exist                                                                       |
| `RAXSIZE1003` | The `size --report` file already exists                                                                  |
| `RAXPKG1001`  | The application identity in the project is invalid, or the package icon is missing                       |
| `RAXPKG1007`  | The Flathub sources cannot be generated; neither or both of `--git-commit` and `--git-tag` still exits 2 |
| `RAXAS1001`      | The packer's source directory does not exist                                                             |
| `RAXCREATE003`   | The `rax-create` destination is not empty and `--force` is not given                                   |

Unknown options and commands, missing arguments, invalid values and a target
of another operating system (`RAXPKG1004`) still exit 2. Human output writes a
fault as its message without the leading code (`The selected project does not
exist.`, then the `Help for RAXDEV1002` line), and a usage error ends with the
usage line and the help command. Scripts test the exit code or read
`fault.code` from `--format json`, which keeps every code. The Windows administration verifier keeps its documented 0/1/2.
Select JSON output with `--format json`; `--output json` remains a hidden alias
for `dotnet rax`, the asset packer and the verifier until 2.0, and
`RunicArtifex.Create` keeps `--output` (`-o`) as its destination directory. Regenerate
installed completion scripts after updating. Since SDK `0.12.0` these tools,
and the Bridge generator, roll forward to a newer major .NET runtime, so a
machine with only a newer .NET SDK builds the application.

## More help

- Guides with their own troubleshooting sections:
  [embed and serve assets](assets/README.md#troubleshooting) and the
  [Translations .NET quick start](https://github.com/Runic-Artifex/runic-translations-sdk/blob/v0.15.1/docs/guides/translations/quickstart-dotnet.md#troubleshooting).
- The [0.13.0 release notes](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/eng/release/notes/0.13.0.md#upgrading)
  list the steps for upgrading from 0.12, the
  [migration guide](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/docs/migration-1.0.md#from-012-to-013)
  has before and after tables, and the
  [0.12.1 release notes](https://github.com/Runic-Artifex/runic-sdk/blob/v0.24.0/eng/release/notes/0.12.1.md#what-to-update)
  the .NET, Node and Bun versions of the security patch.
- [Debugging an application](application/guides/debugging.md) covers the
  .NET debugger, the browser's developer tools, the dock and Runic Inspect,
  with its own troubleshooting section.
- [Support](https://docs.runic-artifex.eu/support/) explains how to report a
  problem.
