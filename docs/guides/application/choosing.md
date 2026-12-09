# Choosing a host and MVVM library

The [creator](https://docs.runic-artifex.eu/create/) and `dotnet new rax-app`
ask two questions that shape a project: which host opens the Window, and which
library the ViewModels use. The defaults are Runic Artifex Desktop and ReactiveUI. Keep
them unless one of the reasons below applies. Either way the Window
declaration, the Views, the generated clients and the frontend are the same, and
switching later changes a few lines.

| Choice                           | Template option            | Choose it when                                                             |
| -------------------------------- | -------------------------- | -------------------------------------------------------------------------- |
| Runic Artifex Desktop (default)  | `--host desktop`           | You are building a desktop app. It is the first-class host.                |
| Runic Artifex Desktop with GTK 4 | `--linux-gtk 4`            | Your Linux users run GTK 4 and WebKitGTK 6.                                |
| CS-WebUI                         | `--host cswebui`           | A browser window is enough and you want the smallest runtime.              |
| ReactiveUI (default)             | `--view-models reactiveui` | You are starting fresh, or already use ReactiveUI. It is the primary path. |
| CommunityToolkit.Mvvm            | `--view-models toolkit`    | Your team or existing ViewModels use CommunityToolkit.Mvvm.                |

Unfamiliar words, such as Window, View, Host or model context, are defined in
the [glossary](glossary.md).

## Window host

### Runic Artifex Desktop (default)

Runic Artifex Desktop opens each Window as a native window with the platform's embedded
WebView: WebView2 on Windows, WKWebView on macOS and WebKitGTK on Linux. It is
Runic Artifex's first-class host; Desktop features and fixes come first.

ViewModels get native file dialogs, the clipboard and the file launcher by
taking `IFileDialogs`, `ITextClipboard` or `IWindowPlatformServices` in their
constructor. The template registers them, and the provider is selected from the
backend that is running, so a GTK 4 process never loads the GTK 3 provider:

```csharp docs-test=template:WorkspaceServices.cs
// Per-window file dialogs, clipboard and file launcher from the provider for the running backend. A
// ViewModel can take IFileDialogs, ITextClipboard or IWindowPlatformServices in its constructor; they
// bind to the native window when it opens and report OwnerUnavailable until then, as in tests.
```

When the WebView runtime is missing, the template's Window falls back to an
installed browser and writes the reason to standard error; `dotnet rax doctor`
lists what a machine needs. `--host desktop` uses GTK 3 with WebKitGTK 4.1 on
Linux. Adding `--linux-gtk 4` selects GTK 4.12 or newer with WebKitGTK 6.0 and
xdg-desktop-portal file dialogs, and changes nothing on Windows and macOS.
Since SDK `0.11.0`, a declared menu bar (`DesktopHostOptions.MenuBar`) also
shows natively in Windows and GTK windows, and can move into the Linux global
menu; `MenuBarPresentation = Page` or `None` keeps it out of the window.
`RaxApplicationFrontendDelivery=Embedded` packs the frontend into the
application assembly, so a single-file or NativeAOT executable carries it.
Since SDK `0.15.0`, new projects serve the page from the native server,
`RunicArtifex.Desktop.NativeServer`, so the application needs no ASP.NET Core;
`--desktop-server kestrel` keeps ASP.NET Core Kestrel for an application that
uses ASP.NET Core itself (see
[the presentation server](../desktop/host-selection.md#presentation-server)).
[Ship a Desktop application](../desktop/shipping.md) covers publishing, signing
and packaging for each platform.

### CS-WebUI (best effort)

CS-WebUI opens a browser window: an installed browser in app mode, or the
platform WebView when no browser is found. Chrome, Edge and other
Chromium-based browsers work best; Firefox works without app mode.

CS-WebUI is a supported second host on a best-effort basis. Where something
cannot work well with it, Runic Artifex limits or diagnoses the capability instead of
holding back Runic Artifex Desktop. A browser window has no native owner, so the
platform services resolve but report `OwnerUnavailable`. In exchange its
runtime is smaller: in one
[Linux measurement](../desktop/size-and-tuning.md) the same NativeAOT
application was 5.16 MiB with CS-WebUI and 10.42 MiB with Runic Artifex Desktop,
excluding the browser.

`RunicArtifex.Application.Views.CsWebUi` is a prerelease, `0.17.0-preview.1`, and
needs CsWebUi 2.5.0-beta.4.9 or later. Since SDK `0.11.0` it can declare a menu
bar that the page renders (`RaxCsWebUiHostOptions.MenuBar`), and its Bridge
works under a policy without `'unsafe-eval'`. Since SDK `0.15.0` it serves
an embedded frontend (`RaxApplicationFrontendDelivery=Embedded`) from the
assembly, as Runic Artifex Desktop does. Since SDK `0.16.0` a CS-WebUI window
shared with WebUI's `MultiClient` reports its pages through
`IRaxConnections`, files reach .NET as [uploads](samples/files.md#blobs-and-uploads),
which each window serves from a loopback endpoint of its own, and `0.16`
pages and hosts carry a session in each request, so a page never acts for
one that just left. Update any copy of the Views client that you keep
outside `www/`: an older script receives no state, and one before `0.16` is
only partly protected. Since SDK `0.23.0` the CS-WebUI host catches up with
Runic Artifex Desktop in a `UseWebView` window on Windows and Linux: a guarded Window
keeps the window open while its guard decides, the close drain works, and the
window reports and restores its placement
([closing a window](../desktop/window-close-lifecycle.md#cs-webui-preview)).

|                                        | Runic Artifex Desktop                                                  | CS-WebUI                                                    |
| -------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------- |
| Window                                 | Native window with the embedded WebView; installed browser as fallback | Installed browser in app mode; platform WebView as fallback |
| File dialogs, clipboard, file launcher | Native, through `AddRaxPlatformServices()`                             | Report `OwnerUnavailable`                                   |
| Linux runtime                          | GTK 3 and WebKitGTK 4.1, or GTK 4.12 and WebKitGTK 6.0                 | A Chromium-based browser, or GTK 3 and WebKitGTK 4.1        |
| Menu bar                               | Native, in the Linux global menu, or rendered by the page              | Rendered by the page                                        |
| Frontend                               | `www` folder, or in the assembly (`Embedded`)                          | `www` folder, or in the assembly (`Embedded`, since 0.15.0) |
| .NET package                           | `RunicArtifex.Application.Views.Desktop`                               | `RunicArtifex.Application.Views.CsWebUi`                    |
| Host script in `index.html`            | `rax-views.js` (`rax-desktop-views.js` was removed in 0.23)            | `rax-views.js` (`rax-cswebui.js` was removed in 0.23)       |
| Support                                | First-class                                                            | Best effort                                                 |

### Switching host later

The application body is the same on every host. It opens the Window and waits
until it closes:

```csharp docs-test=template:Program.cs
static async Task<int> RunAsync(IRaxWindowHost host)
{
    await using var window = await host.OpenWindowAsync<WorkspaceWindow>(new RaxWindowOptions { Width = 1000, Height = 700 });
    await window.WaitForCloseAsync();
    return 0;
}
```

Only the entry point names the host. Runic Artifex Desktop runs the body on the event
loop the platform needs:

```csharp docs-test=template:Program.cs
return RaxDesktopHost.Run(provider, options, hostOptions, RunAsync);
```

Since SDK `0.11.0`, the template's `hostOptions` send a
Content-Security-Policy without `'unsafe-eval'` outside `Development`
(`RaxDesktopHostOptions.ContentSecurityPolicy`).

CS-WebUI runs the same body:

```csharp docs-test=template:Program.cs host=cswebui
return RaxCsWebUiHost.Run(provider, RunAsync);
```

To switch, change that line and its `using`, the host package in the project
file, and, before SDK `0.7.0-preview.9`, the host script in `index.html`.
CS-WebUI takes no `RaxDesktopHostOptions`: give its page a policy with a
`<meta http-equiv="Content-Security-Policy">` element instead.
Since `0.7.0-preview.9`, both hosts also provide their Views client as
`rax-views.js`. A page that loads it, as the template does, names no host
and needs no change. Generate a project with the other `--host` in the
[creator](https://docs.runic-artifex.eu/create/) to compare the files.

## ViewModel library

### ReactiveUI (default)

ReactiveUI is Runic Artifex's primary MVVM path and the template default. Runic Artifex targets
ReactiveUI 26 with its `ReactiveUI.Primitives` flavour, chosen for NativeAOT,
through `RunicArtifex.Application.Views.ReactiveUI`. Commands are ordinary
`ReactiveCommand`s; the template's Counter page is one read-only property, two
settable properties and one command:

```csharp docs-test=template:WorkspaceViewModel.cs
public int Count
{
    get => _count;
    private set => this.RaiseAndSetIfChanged(ref _count, value);
}

public int Step
{
    get => _step;
    set => this.RaiseAndSetIfChanged(ref _step, value);
}

// A text form field: the page edits it with the same field binding as Step.
public string Label
{
    get => _label;
    set => this.RaiseAndSetIfChanged(ref _label, value);
}

public ReactiveCommand<RxVoid, RxVoid> IncrementCommand { get; }
```

`AddRaxReactiveModelContext()` makes every command deliver its results on
the Window's model context, so a command needs no scheduler argument:

```csharp docs-test=template:WorkspaceServices.cs
services.AddRaxReactiveModelContext();
services.AddScoped<WorkspaceViewModel>();
```

If you know ReactiveUI from System.Reactive: `RxVoid` replaces `Unit`,
`ISequencer` replaces `IScheduler`, and awaiting a command needs
`using ReactiveUI.Primitives.Signals;`. Applications that must stay on
System.Reactive use `RunicArtifex.Application.Views.ReactiveUI.Reactive` instead;
never reference both flavours in one application. Navigation has a ReactiveUI
adapter with observable region state, Back and result commands, and leave
guards asked through an `Interaction`; see
[pages and navigation](guides/pages-and-navigation.md#with-reactiveui).

### CommunityToolkit.Mvvm

CommunityToolkit.Mvvm is supported with its own idiomatic path: source-generated
partial properties and relay commands, with no Runic Artifex adapter package. The same
Counter page reads:

```csharp docs-test=template:WorkspaceViewModel.cs view-models=toolkit
[ObservableProperty]
public partial int Count { get; private set; }

[ObservableProperty]
public partial int Step { get; set; }

// A text form field: the page edits it with the same field binding as Step.
[ObservableProperty]
public partial string Label { get; set; }

[RelayCommand]
private void Increment() => Count += Step;
```

### What stays the same

|                    | ReactiveUI                                  | CommunityToolkit.Mvvm                   |
| ------------------ | ------------------------------------------- | --------------------------------------- |
| .NET package       | `RunicArtifex.Application.Views.ReactiveUI` | `CommunityToolkit.Mvvm`                 |
| Window             | `RaxWindow<TViewModel>`                     | `RaxWindow<TViewModel>`                 |
| Views              | `ReactiveRaxView<TViewModel>`               | `RaxView<TViewModel>`                   |
| Commands           | `ReactiveCommand.Create`, `CreateFromTask`  | `[RelayCommand]`                        |
| Model context      | `AddRaxReactiveModelContext()`              | Provided by the host                    |
| Navigation helpers | `RunicArtifex.Navigation.ReactiveUI`        | Region properties and `PropertyChanged` |

In both, the C# setter's accessibility decides what the frontend may set: a
public setter adds `set<Property>` to the generated client, and a private
setter keeps the property read-only. Command bodies run on the Window's model
context, so setting a property after `await` is correct in both; see
[ViewModel state and threads](guides/model-context.md).

## Packages for each choice

The template references what each choice needs. For the defaults:

```xml docs-test=template:RaxWindowApp.csproj
<PackageReference Include="RunicArtifex.Application.Views.ReactiveUI" Version="<VERSION>" />
<PackageReference Include="RunicArtifex.Application.Views.Desktop" Version="<VERSION>" />
<!-- The server Runic Artifex Desktop serves the page from: the native server, without ASP.NET Core. RunicArtifex.Desktop.Kestrel
     replaces it for an application that uses ASP.NET Core itself. -->
<PackageReference Include="RunicArtifex.Desktop.NativeServer" Version="<VERSION>" />
```

`--desktop-server kestrel` references `RunicArtifex.Desktop.Kestrel` instead of
`RunicArtifex.Desktop.NativeServer`, `--linux-gtk 4` adds `RunicArtifex.Desktop.Gtk4`, `--host cswebui` references
`RunicArtifex.Application.Views.CsWebUi` instead, and `--view-models toolkit`
references `CommunityToolkit.Mvvm` instead of the ReactiveUI adapter. Each host
package brings `RunicArtifex.Application.Views` and its build targets. The frontend
installs `@runic-artifex/views` and the binding for its framework. To add Runic Artifex
to a project you already have, follow
[add Runic Artifex to an existing app](existing-app.md).

## Next steps

- [Windows and Views, step by step](tutorial/README.md) walks through the
  generated project.
- [Pages and navigation](guides/pages-and-navigation.md) shows how a Window
  changes pages.
- [ViewModel state and threads](guides/model-context.md) explains the model
  context and translated text in ViewModels.
