# Hosted applications

A Runic Artifex Desktop application, the **host**, can show the Windows of another Runic Artifex
Desktop application, the **guest**, in native windows of its own. Use it for a
launcher, a suite shell or an IDE-like application that runs its tools as
separate processes. Each guest keeps its own process, ViewModels, translations
and Runic Artifex version, so a guest that crashes takes only its own windows with it.
The host owns the frames, the placement and the activation. It shows the
guest's menu bar and dialogs, and it decides what the guest may do.

**Experimental since SDK `0.17.0`.** The host and guest APIs, the test host and
the [Runic Artifex host protocol](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/specs/desktop/host-protocol.md)
report [`RAXDESK103`](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/docs/experimental.md#raxdesk103).
They can change in a minor release, also after 1.0. Suppress the ID in the
host, the guest and their tests.

**Checked with**: Runic Artifex CI runs the
[hosted windows example](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/examples/hosted-windows/README.md)
on Linux x64. A shell hosts a counter in a WebKitGTK window, and the counter's
tests run under the test host. The protocol's conformance scenarios and the
native smoke run on Windows, macOS and Linux.

## Opt in a guest

An application can be hosted only through a code path of its own, reached by a
parameter it defines. Runic Artifex has no flag or environment variable for it, so an
application without such a path cannot be hosted, and the processes it starts
never inherit the mode:

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Application.Views.Desktop/README.md
#pragma warning disable RAXDESK103 // Hosted application windows are experimental.
if (args is ["hosted"])
{
    try
    {
        return RaxDesktopHost.Run(provider, new DesktopHostOptions(),
            new RaxDesktopHostOptions { Guest = RaxGuestOptions.FromStandardInput() },
            async host =>
            {
                // When the host goes away while the Window opens, the open throws; Run then returns 0.
                await using var window = await host.OpenWindowAsync<MainWindow>();
                await window.WaitForCloseAsync();
                return 0;
            });
    }
    catch (RaxHostedApplicationException error)
    {
        Console.Error.WriteLine($"Not hosted ({error.Code}): {error.Message}");
        return 1;
    }
}
```

In hosted mode the guest runs no toolkit loop and never shows a window of its
own. Its Windows, ViewModels and pages are unchanged. Their window services go
to the host: the presentation, the menu bar
(`DesktopHost.SetMenuBar`), file dialogs and message boxes
(`services.AddRaxPlatformServices()`), and the clipboard, monitors and file
launcher. The application's locale (`IRaxApplicationLocale`, after
`AddRaxWindowService`) follows the host's until the guest sets its own. Its
pages show the host's appearance. When the host goes away, the Windows close and
`Run` returns.

## Start a guest from a host

`IRaxHostedApplications`, from `RaxDesktopHost.HostedApplications` or
`services.AddRaxHostedApplications()`, starts the guest's executable directly
with the guest's parameter. It shows each guest Window in a native window of the
host:

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Application.Views.Desktop/README.md
#pragma warning disable RAXDESK103 // Hosted application windows are experimental.
var applications = host.HostedApplications;
applications.WindowOpened += (_, e) => Console.WriteLine($"{e.Window.Application.Guest.Name} opened {e.Window.Type}");
await using var tool = await applications.StartAsync(
    new RaxGuestStartInfo("/opt/tool/Tool", ["hosted"]),
    new RaxHostedApplicationOptions { Policy = new ToolWindowPolicy() });
var exitCode = await tool.Exited;
```

Each `StartAsync` starts a guest process for this host session. A failed start
ends the guest's process tree and throws `RaxHostedApplicationException` with
a code such as `guest-start-timeout` or `guest-not-hostable`. When the guest
exits or crashes, the host closes its windows and completes `Exited`.
`StopAsync` asks it to shut down, and the host's own exit stops every guest.

The host's language and theme reach the guest. `IRaxApplicationLocale.SetLocaleAsync`
switches every guest with the host. `DesktopHost.SetColorSchemeAsync` applies to
the guest's windows too, because they are native windows of the host.

## Decide what a guest may do

`IRaxHostedWindowPolicy` decides each window, presentation request, menu,
dialog and window service. Every member has a default. Without a policy, every
window, menu and dialog shows unchanged. The clipboard is read and written only
for the window the user works in, and only `http`, `https` and `mailto` links
and files the user gave the guest are opened. `RaxHostedLimits` bounds the
rate of menus, dialogs, launches and announcements.

A guest words its own dialog titles and menu texts, and nothing marks them as
the guest's. A host that does not ship the guest itself can mark them, or narrow
what the guest may open. The example's shell puts the guest's name in front of
each dialog title and opens only the Runic Artifex documentation:

```csharp docs-test=source:examples/hosted-windows/Shell/CounterPolicy.cs
public sealed class CounterPolicy : IRaxHostedWindowPolicy
{
    // A guest's dialogs show over its window with the guest's own title and text, which nothing marks as the guest's: the
    // shell puts the guest's name in front of each title.
    public ValueTask<RaxHostedDialogDecision> DialogAsync(RaxHostedDialogRequest request, CancellationToken cancellationToken)
    {
        var guest = request.Window.Application.Guest.Name;
        return ValueTask.FromResult(RaxHostedDialogDecision.Apply(request.MessageBox is { } messageBox
            ? request with { MessageBox = messageBox with { Title = Mark(guest, messageBox.Title) } }
            : request with { Title = Mark(guest, request.Title) }));
    }

    // Narrower than the defaults, which open any web or mail link the user's active window asks for: the shell opens only
    // the Runic Artifex documentation, and no files. The guest sees a refusal as PermissionDenied.
    public ValueTask<RaxHostedServiceDecision> ServiceAsync(RaxHostedServiceRequest request, CancellationToken cancellationToken) =>
        ValueTask.FromResult(request.IsAllowedByDefault && (request.Kind != RaxHostedServiceKind.Launch || MayOpen(request.Uri))
            ? RaxHostedServiceDecision.Allow()
            : RaxHostedServiceDecision.Refuse("The shell opens only the Runic Artifex documentation."));
    // ...
}
```

## Test a guest

`RaxTestHost` from `RunicArtifex.Application.Testing` plays the host. It starts the
built guest with its parameter, answers its window, menu, dialog and window
service requests, and changes its locale and appearance. It needs no host
application and, for a guest that does not wait for its page to connect, no
browser:

```csharp docs-test=source:examples/hosted-windows/Counter/Tests/HostedCounterTests.cs
var start = RaxServeOnlyApplication.CreateStartInfo(typeof(HostedCounterTests).Assembly
    .GetCustomAttributes<AssemblyMetadataAttribute>().Single(attribute => attribute.Key == "CounterTool").Value!);
start.ArgumentList.Add("hosted");
return RaxTestHost.StartGuestAsync(start, options);
// ...
await using var host = await StartAsync(new RaxTestHostOptions { Locale = "de" });
var window = await host.WaitForWindowAsync(nameof(CounterWindow), Wait);

await WaitForMenuAsync(window, "Zähler", "Zurücksetzen…");
```

The example's tests also switch the host's language, answer the guest's
message boxes and check that a link reaches the host's launcher.

## Platform notes

- Hosts and guests run on Runic Artifex Desktop only. A CS-WebUI, hosted or serve-only
  application cannot host.
- Hosted windows have no installed-browser fallback, because a browser tab would
  send the user's own `127.0.0.1` cookies to the guest. On Linux the host selects
  an embedded backend: `DesktopHostOptions.Linux.EmbeddedBackend = LinuxEmbeddedBackend.Gtk3WebKit41`,
  or `WithGtk4()` from `RunicArtifex.Desktop.Gtk4`.
- **WebView2**: each guest session gets an InPrivate profile in a user data folder
  of its own, with a browser process of its own. The folder is deleted after the
  session.
- **WKWebView and WebKitGTK**: a guest session's data store lives only while one
  of its windows is open. A guest that opens a window after all its windows
  closed starts with empty cookies and storage.
- **macOS**: while a hosted window is key, the one menu bar shows the host's
  application menu and then the guest's menus.
- **GTK 4**: since SDK `0.21.0`, choosing an item of a hosted window's native
  menu bar, by pointer or with the bar's keyboard navigation, or of the
  desktop's global menu counts as the user activating that window, as on
  Windows, macOS and GTK 3. Before, the guest's clipboard and launch requests
  from it stayed refused until the user switched away and back.
- **Windows**: a guest runs in a kill-on-close job object, which ends it also
  when the host crashes. On Linux and macOS it leads a process group, and a guest
  whose host crashed exits when its standard input ends.

## Security

Both sides opt in. The channel is a loopback WebSocket that only the process
that started the guest can join, and web pages cannot reach it. A guest's page
gets none of the host's credentials or cookies. A guest reaches its own windows
only, and elevated or other-user guests refuse hosted mode. Since SDK `0.21.0`,
a Linux guest that holds capabilities without running as root (a non-empty
`CapEff` or `CapPrm`, from `setcap` or ambient capabilities) counts as
elevated too: it refuses with `guest-elevated`, and with both opt-ins with
`guest-elevated-host-not-elevated`, since an elevated pair needs a root parent
whose capability sets cover the guest's. Run such a guest without
capabilities. Any process of the
same user that knows a guest's parameter can host it, so `RaxGuestOptions.AcceptHost`
is a product filter, not a security boundary. The
[security guide](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/docs/security.md#hosted-application-windows)
lists what Runic Artifex enforces and what a host should keep in its policy.

The [RunicArtifex.Application.Views.Desktop README](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Application.Views.Desktop/README.md#hosted-applications)
describes every option, event and limit.

From SDK `0.18.0` a host can also show a guest's Window in a region of its own
page instead of a window: see [hosted regions](hosted-regions.md).
