# Host Runic Artifex Views in a WPF app

Keep your WPF shell and present one page as a Runic Artifex web View with
`RaxViewHost`. This guide covers the project layout, the page's scripts, the
frontend build, close guards and startup.

It builds on step 3 of [Adopt Runic Artifex incrementally in WPF](wpf-incremental.md).
`RaxViewHost`, `GuardWindowClose` and the package-only project layouts below
are new in SDK `0.7.0-preview.7`. With `0.7.0-preview.6`, compose `RaxWebView`,
`DesktopHost` and `CreateWpfViewAsync` yourself. The WPF web adapter is stable
since SDK `0.9.0`; its former experimental ID `RAXWPF001` is retired, so
remove its suppressions.

## What stays in WPF

The WPF application keeps its `Application`, its windows, its dispatcher, its
DI container, its native dialogs and its navigation. A web View is one more
control in the visual tree. It presents an existing ViewModel, the same object
that a native WPF View can bind to, so the user can switch between the two
without losing a draft.

The
[hybrid editor example](https://github.com/Runic-Artifex/sdk/tree/v0.25.0/examples/wpf-hybrid-editor)
is the complete application this guide quotes. Its notes list and dialogs are
WPF; its editor page can switch between WPF controls and a web View.

## Choose a project layout

The build generates the web View's TypeScript client and C# Bridge from your
ViewModels. There are two layouts.

### Split: a WPF-free model project

The ViewModels and the web View declaration live in a class library without
WPF. It references `RunicArtifex.Application.Views`, which turns generation on, and it
builds the frontend:

```xml docs-test=source:tests/fixtures/application/wpf-bridge-consumer/Split/Model/SplitModel.csproj
<PropertyGroup>
  <OutputType>Library</OutputType>
  <TargetFramework>net10.0</TargetFramework>
  ...
  <RaxApplicationFrontendCompositionType>SplitModel.RaxViewsComposition</RaxApplicationFrontendCompositionType>
  <RaxApplicationFrontendDirectory>$(MSBuildProjectDirectory)/../Frontend</RaxApplicationFrontendDirectory>
  ...
</PropertyGroup>
<ItemGroup>
  <PackageReference Include="Microsoft.Extensions.DependencyInjection.Abstractions" Version="$(RaxContainerVersion)" />
  <PackageReference Include="RunicArtifex.Application.Views" Version="$(RaxPackageVersion)" />
</ItemGroup>
```

The WPF application references `RunicArtifex.Application.Views.Wpf`, the model
project and, since SDK `0.15.0`, the server that serves the WebView's page:
`RunicArtifex.Desktop.NativeServer`, which needs no ASP.NET Core, or
`RunicArtifex.Desktop.Kestrel`, as this fixture does. Without either the build fails
with `RAXDESK004`. It needs no Runic Artifex properties: the package's build targets
copy the model project's built frontend, `Frontend/dist`, to the application's
`www/` folder:

```xml docs-test=source:tests/fixtures/application/wpf-bridge-consumer/Split/App/SplitApp.csproj
<PropertyGroup>
  <OutputType>WinExe</OutputType>
  <TargetFramework>net10.0-windows</TargetFramework>
  <UseWPF>true</UseWPF>
  ...
</PropertyGroup>
<ItemGroup>
  <PackageReference Include="Microsoft.Extensions.DependencyInjection" Version="$(RaxContainerVersion)" />
  <PackageReference Include="RunicArtifex.Application.Views.Wpf" Version="$(RaxPackageVersion)" />
  <!-- The presentation server (since 0.15). -->
  <PackageReference Include="RunicArtifex.Desktop.Kestrel" Version="$(RaxPackageVersion)" />
  <ProjectReference Include="../Model/SplitModel.csproj" />
</ItemGroup>
```

The application declares no web View of its own, so its own generation is
optional. The hybrid example turns it off with
`RaxApplicationFrontendGenerationEnabled=false`. The application calls the
model project's generated `AddRaxViews()`.

Use the split layout when the ViewModels should also run in tests, in another
host or in a later Runic Artifex Window: a WPF-free project can't depend on WPF types
by accident.

### Single: one WPF project

A single `UseWPF` project can reference only `RunicArtifex.Application.Views.Wpf`
and, since SDK `0.15.0`, a server package.
The adapter turns generation on, and the default `Frontend` folder next to the
project receives the generated client:

```xml docs-test=source:tests/fixtures/application/wpf-bridge-consumer/Single/WpfSingle.csproj
<PropertyGroup>
  <OutputType>WinExe</OutputType>
  <TargetFramework>net10.0-windows</TargetFramework>
  <UseWPF>true</UseWPF>
  ...
</PropertyGroup>
<ItemGroup>
  <PackageReference Include="Microsoft.Extensions.DependencyInjection" Version="$(RaxContainerVersion)" />
  <PackageReference Include="RunicArtifex.Application.Views.Wpf" Version="$(RaxPackageVersion)" />
  <!-- The presentation server (since 0.15). -->
  <PackageReference Include="RunicArtifex.Desktop.Kestrel" Version="$(RaxPackageVersion)" />
</ItemGroup>
```

WPF compiles XAML in a temporary `*_wpftmp` project first; that pass reuses
the generated code instead of generating it again. The generator still skips
ViewModels and Views that depend on WPF types, so keep the ViewModels a web
View presents free of WPF types in this layout too. A project that declares
Views but has no `Frontend` folder fails with `RAXBRIDGE014`.

### Where the Translations catalog goes

With [Runic Artifex Translations](../../translations/README.md), the WPF project's
build-time XAML checks (`RaxTranslationsXamlCatalog`, `TranslationsXamlCatalog`
before Translations `0.8.0`) need to see the catalog,
and ViewModels that use the typed `AppText` class need to reference it. In the
split layout these pull in different directions:

- **Catalog in the model project.** ViewModels use `AppText` directly.
  Translations `0.6.0-preview.7` and later check the WPF project's
  XAML against a catalog in a directly referenced project. With
  `0.6.0-preview.5`, the XAML keys are checked only at run time.
- **Catalog in the WPF project.** The XAML checks also work with
  `0.6.0-preview.5`, but ViewModels in the model project can't use `AppText`;
  they receive their texts through an interface that the WPF project
  implements.
- **Single project.** The catalog, the XAML and the ViewModels share one
  project, so both work.

## Declare the web View

A web View is a logical `RaxView<TViewModel>` for an existing ViewModel. The
hybrid example declares it next to its CommunityToolkit.Mvvm editor model:

```csharp docs-test=source:examples/wpf-hybrid-editor/Model/EditorViewModel.cs
public sealed partial class EditorWebView : RaxView<EditorViewModel>;
```

That is enough to generate the client and the Bridge. There is no Runic Artifex
Window: the WPF window stays the window. Register the generated
`AddRaxViews()` with the application's services, next to your own.

## The page: `webui.js` first

The frontend's `index.html` loads two classic scripts before its module:

```html docs-test=source:examples/wpf-hybrid-editor/Frontend/index.html
<script src="webui.js"></script>
<script src="rax-views.js"></script>
<script type="module" src="app.js"></script>
```

- `webui.js` is served by the Runic Artifex Desktop surface that hosts the page. It
  connects the page to .NET; there is no file to copy.
- `rax-views.js` is the Views client of the host. The
  `RunicArtifex.Application.Views.Desktop` package, which the WPF adapter depends on,
  copies it to `www/` on build and publish. Before SDK `0.23.0` it also
  copied it as `rax-desktop-views.js`, which 0.22 deprecated and 0.23
  removed; a page that loads that name gets no Bridge. Since 0.23 an
  assertive announcement of `WpfPlatformServices.ForWindow` is also spoken
  right after a screen reader presses a button in the page.
- `app.js` is your bundled frontend. It calls the generated `connect…()`
  function, here `connectEditor()`.

Without the first two scripts the page loads, but the generated client can't
connect.

## How the frontend reaches the output

On `dotnet build`, the project that generates the client:

1. writes the TypeScript client to `<frontend>/src/generated`,
2. installs the frontend's packages when `package.json` or the lock file
   changed,
3. runs the frontend's `build` script, and
4. copies `<frontend>/dist` to `www/` in the build output.

`dotnet publish` always copies the frontend. In the split layout, the WPF
application copies the model project's `dist` to its own `www/`.
`RaxViewHost` opens `www/index.html` next to the application by default; its
`ContentRoot` and `StartPage` properties change that. Since SDK `0.11.0`,
`<RaxApplicationFrontendDelivery>Embedded</RaxApplicationFrontendDelivery>`
packs the frontend into the application assembly instead of `www/`, and a host
without `ContentRoot` serves it from there. The
[RunicArtifex.Application.Views build properties](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Application.Views/README.md)
change the frontend folder, the package manager and the build command.
Since SDK `0.24.0`, a Linux CI job can build both projects with
`EnableWindowsTargeting` and write their pages to a web bundle, from which the
Windows job publishes without Node.js; see
[Split CI across Linux and Windows runners](../guides/ci-mixed-runners.md#wpf-projects-on-linux).

## Place a `RaxViewHost`

`RaxViewHost` is a WPF element that presents a model through its web View.
Its content is the fallback, shown with the same `DataContext` when the web
View can't open, for example without the WebView2 Runtime. The package
declares the XAML namespace `https://runic-artifex.eu/xaml/views`, with the
prefix `rv`, so the markup doesn't name the assembly. It is new in SDK
`0.7.0-preview.8`; with `0.7.0-preview.7`, use
`clr-namespace:RunicArtifex.Application.Views.Wpf;assembly=RunicArtifex.Application.Views.Wpf`.

```xml docs-test=readme:packages/dotnet/RunicArtifex.Application.Views.Wpf/README.md
<UserControl xmlns:rv="https://runic-artifex.eu/xaml/views"
             xmlns:local="clr-namespace:MyApp">
  <rv:RaxViewHost ViewModel="{Binding}">
    <!-- Shown with the same DataContext when the web View can't open. -->
    <local:NativeEditorView />
  </rv:RaxViewHost>
</UserControl>
```

The host needs the application's services. `Services` is an inherited
property, so set it once on the window, and every host inside, including one
in a `DataTemplate`, receives it:

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Application.Views.Wpf/README.md
RaxViewHost.SetServices(mainWindow, services);
```

The hybrid example creates the host in code instead, in a page View that
navigation created with its own services and model context. It binds `ViewModel`
to the page's `DataContext` and passes the navigation's dispatcher model
context, because WPF and the web View present the same model:

```csharp docs-test=source:examples/wpf-hybrid-editor/App/EditorView.xaml.cs
var host = WebHost = new RaxViewHost { Services = _services, ModelContext = _context, Fallback = new NativeEditorView() };
host.SetBinding(RaxViewHost.ViewModelProperty, new Binding());
// ...
host.StateChanged += (_, _) => PresentationError.Text = host.State == RaxViewHostState.Failed
    ? $"Web editor unavailable: {host.Error?.Message} You can keep editing natively or reload the web editor."
    : "";
EditorHost.Content = host;
```

The host opens when it is loaded and has a `ViewModel` and `Services`, and closes
when it is unloaded. It borrows the model, the services and the context: it
never creates or disposes a ViewModel, a scope or a navigation entry.
`State`, `Error` and `StateChanged` report failures, and `ReloadAsync()`
retries. Closing the host cancels the web View's unfinished operations, such
as a Save started from the page; the model and its draft stay.

Since SDK `0.11.0`, three more properties shape the presentation; changing one
reopens the host:

- `WebContent` sets what the page may do beyond the application's origins:
  external navigation, downloads and developer tools. `null`, the default, is
  `DesktopWebContentPolicy.Default`.
- `ContentSecurityPolicy` sends a `Content-Security-Policy` with the page. The
  Bridge needs `'self'` scripts and connections and no `'unsafe-eval'`.
- `Desktop` shares one application-owned `DesktopHost`, and its listener,
  between hosts. Dispose it after the hosts that use it have unloaded.

## Platform services for the window

A ViewModel that takes `IWindowPlatformServices` gets them for the WPF window
from `WpfPlatformServices.ForWindow(mainWindow)`, called on the window's thread:
file dialogs, the clipboard and the file launcher, with dialogs modal to that
window. Since SDK `0.11.0` they also announce messages to the screen reader
through UI Automation, show context menus and message boxes, drag files out,
read and write clipboard formats beyond text, and set a badge and progress on
the taskbar button. The
[RunicArtifex.Application.Views.Wpf README](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Application.Views.Wpf/README.md#platform-services-for-a-wpf-window)
describes each.

## Guard the window's close

Disposing the services at exit retires navigation entries without asking
their departure guards, so a dirty draft would be lost. Set `GuardWindowClose` on the main window's
`NavigationHost` to ask the same guards as Back does:

```xml docs-test=source:examples/wpf-hybrid-editor/App/MainWindow.xaml
<rn:NavigationDialogHost Region="{Binding Dialog}" />
<!-- Closing the window asks the editor's departure guard, as Back does. -->
<rn:NavigationHost x:Name="Main" Region="{Binding Main}" GuardWindowClose="True" />
```

Closing the window, with the close button, Alt+F4 or `Close()`, is then
cancelled while the region has entries, and the region is cleared
instead. Each entry's guard can ask in the dialog region, for example with
`LeaveConfirmation.InDialog`. When the clear commits, the window closes; when
a guard refuses, it stays open. Two cases skip the guards:

- `Application.Shutdown()` ignores a cancelled close. Close the main window
  instead of calling `Shutdown()`.
- WPF doesn't raise `Closing` when the Windows session ends. Handle
  `Application.SessionEnding` yourself if drafts must survive a log-off.

A guard registered on the navigator is asked once for each guarded region
that has entries. For one window-wide question, such as "Discard the unsaved
changes in this window?", register a guard from
`WindowCloseConfirmation.Create`, or wrap an existing guard with
`WindowCloseConfirmation.OncePerClose`; both are new in SDK `0.11.0`. A close
then asks it once, however many regions it clears. See the RunicArtifex.Navigation.Wpf
README,
["Asking once per window close"](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Navigation.Wpf/README.md#asking-once-per-window-close).

The guard belongs to the window, not to the loaded host. A host on an
unselected tab is unloaded and its View discarded, but the window keeps
guarding its region, so a draft on a hidden tab is still asked about:

```xml docs-test=skip:illustrative-fragment
<!-- CustomersTabView.xaml, the View of a tab in a TabControl bound with NavigationSelector.Region -->
<rn:NavigationHost Region="{Binding Pages}" GuardWindowClose="True" />
```

Selecting another tab loses nothing: the tab's page region keeps its entries.
When the tab's model owns that region, the switch asks its current page as a
retained departure, which a `LeaveConfirmation` without `askOnRetain` allows
without asking; this is new in SDK `0.7.0-preview.8`, and before it a tab
switch asked only the tab model. Closing the window clears every region a guarding
host has loaded with, one after another, and stops at the first that a guard
keeps, so a tab that was never selected isn't asked. Since SDK `0.12.0`, tabs
that keep their own stacks avoid this: when a page owns the tab regions and
selects among them with a `NavigationSelection` bound through
`NavigationSelector.Selection`, closing the window retires the page and asks
every page of every tab, whichever is selected. See the RunicArtifex.Navigation.Wpf
README,
["Tabs with their own stacks"](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Navigation.Wpf/README.md#tabs-with-their-own-stacks)
and
["Tabs and other hosts that unload"](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Navigation.Wpf/README.md#tabs-and-other-hosts-that-unload).

## Start windows in code, not with `StartupUri`

With `StartupUri`, WPF creates the window from XAML right after `OnStartup`
returns. It doesn't wait for anything that `OnStartup` awaits, and the window
has no constructor parameters for services. So a window that needs services,
a navigation scope or a translation manager at load time can see none of
them.

The hybrid example therefore has no `StartupUri`. `OnStartup` builds the
services, creates the window's scope, starts the first page with
`Main.Start(...)` and then shows the window with its regions. `Start` runs
synchronously, so a page that can't be constructed throws at startup instead of
being lost in an `async void OnStartup`:

```csharp docs-test=source:examples/wpf-hybrid-editor/App/App.xaml.cs
protected override void OnStartup(StartupEventArgs e)
{
    base.OnStartup(e);
    _services = AddServices(new ServiceCollection()).BuildServiceProvider();
    _windowScope = _services.CreateScope();
    var regions = _windowScope.ServiceProvider.GetRequiredService<AppRegions>();
    regions.Main.Start(NavigationTarget.Create<NotesListViewModel>()); // throws if the list can't be created
    new MainWindow { DataContext = regions }.Show();
}

protected override void OnExit(ExitEventArgs e)
{
    _windowScope?.Dispose();
    _services?.Dispose();
    base.OnExit(e);
}
```

If you keep `StartupUri`, everything the window needs when it loads must exist
when `OnStartup` returns: build the services synchronously, give the window
its services from its constructor, and create a Translations manager with the
synchronous `CreateManager` instead of an awaited `CreateManagerAsync`. Only
Translations `0.6.0-preview.7` and later have `CreateManager`.
`StartupUri` remains fine for a window that needs no services when it loads.

`ServiceProvider.Dispose()` in `OnExit` starts the navigator's shutdown but
doesn't wait for it. When owned cleanup must finish, dispose the provider
asynchronously after `app.Run()` returns in a custom `Main`, as the
[RunicArtifex.Navigation.Wpf guide](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Navigation.Wpf/README.md#disposal-at-exit)
shows. Never block the dispatcher on `DisposeAsync` while it runs.

## Limits

- WPF runs on .NET 10 on Windows, and the web View needs the Microsoft Edge
  WebView2 Runtime. The projects also compile on Linux and macOS with
  `EnableWindowsTargeting`.
- One host presents one surface. WPF elements can't draw over the web View
  (the usual HWND airspace rule).
- Tab and Shift+Tab move into the web page and, at the page's last or first
  tab stop, back out to the surrounding WPF controls.
- There is no browser fallback: on a machine without WebView2 the host shows
  its fallback content.
- Since SDK `0.11.0`, `RunicArtifex.Desktop`, which the WPF adapter brings, depends on
  `RunicArtifex.Platform.Linux.DBus` and Tmds.DBus.Protocol on every OS, so the
  application ships those two managed assemblies, unused on Windows.

## Next steps

- [Adopt Runic Artifex incrementally in WPF](wpf-incremental.md) is the migration path
  this guide belongs to.
- [Port a WPF view to a web page](wpf-views.md) maps each habit of a WPF
  view to the Runic Artifex feature that replaces it on the page.
- [Pages and navigation](../guides/pages-and-navigation.md) explains regions,
  guards and dialog results.
- The
  [RunicArtifex.Application.Views.Wpf README](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Application.Views.Wpf/README.md)
  lists every `RaxViewHost` property and the lower-level API.
