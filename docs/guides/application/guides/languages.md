# The application's language

Since SDK `0.17.0`, one language drives every Window of a Runic Artifex application: the
page, the text references that ViewModels produce, the native menus and
dialogs, the package metadata and, with an optional package, Runic Artifex's own
messages. This guide shows the application locale, the translated template,
Runic Artifex's own text in English and German, and how to test the language.

The text itself comes from
[Runic Artifex Translations](https://github.com/Runic-Artifex/translations/blob/v0.17.0/docs/guides/translations/rax-views.md)
0.16.0 (SDK `0.23` used 0.15.1, SDK `0.22` 0.14.0, SDK `0.21` 0.13.0, SDK `0.20` 0.12.0, SDK `0.19` 0.11.0, SDK `0.18` 0.10.0, SDK `0.17` 0.9.1). The core Runic Artifex packages don't depend on it: without a catalog, nothing
changes, and Runic Artifex's own text stays English.

## Start from the template

`--translations` (since SDK `0.17.0`) creates an application that is translated
from the start. It works with every frontend and both ViewModel libraries:

```sh docs-test=commands
dotnet new install RunicArtifex.Application.Templates@<VERSION>
dotnet new rax-app --name MyApp --frontend react --package-manager npm --host desktop --linux-gtk 3 --desktop-server native --view-models reactiveui --tests --translations
```

The project gets one catalog in English and German, `Frontend/translations`,
which the page and C# share; `dotnet build` checks every translation on both
sides. ViewModels produce text references instead of sentences, the page has a
language list, every Window follows the application's language, and the tests
check the translated text. `Program.cs` starts in the language that
`RAX_LOCALE` names, else the best match for the operating system's
languages:

```csharp docs-test=template:Program.cs host=desktop translations=true
// The application is the same on every host: open the Window, then wait until it closes.
async Task<int> RunAsync(IRaxWindowHost host)
{
    // The application's language: RAX_LOCALE (RAX_LOCALE=de dotnet run starts in German), else the best match for
    // the operating system's languages. Save the user's choice and pass it here to keep it across starts.
    await provider.StartLanguageAsync(Environment.GetEnvironmentVariable("RAX_LOCALE"));
```

Try another language without changing your system with
`RAX_LOCALE=de dotnet rax dev`. To add a language, add it to `locales` in
`Frontend/translations/rax.json`, copy `en.ramf2` to `<locale>.ramf2` and
translate it.

Since SDK `0.20.0`, a React, Vue, Svelte or SvelteKit page, and Angular built
with Vite (`--angular-build vite`), compiles the catalog itself with
`raxTranslations()` from `@runic-artifex/vite-plugin-rax-translations` and
imports it as `virtual:rax-translations/app`. The plugin runs the project's
`RunicArtifex.Translations.Tool` tool, so the page and C# read the same catalog.
Under `dotnet rax dev`, an edited, added or removed message reaches the page
without a build: the page reloads, and with the plugin 0.12 or later an edited
message's text updates in place, keeping the page's state, language and
connection. `dotnet build` and `dotnet publish` produce the same page as
before. Angular built with the Angular CLI runs no Vite plugins: its page
imports the catalog that the .NET build writes to `Frontend/.rax/translations`,
so build again after you edit a message. Applications created from an earlier
template keep working; to move one to the plugin, add the plugin to
`devDependencies` and `raxTranslations()` to the Vite plugins, import
`virtual:rax-translations/app`, `/runtime` and `/transport` instead of the
files in `.rax/translations`, reference
`../.rax/translations/virtual.d.ts` from `src/translations.ts`, and remove
`RaxTranslationsEmitEsm` and `RaxApplicationFrontendTranslations` from the
project file.

### Edit a translation on the page

Since SDK `0.20.0`, select a text with Runic Artifex Inspect (**Alt+Shift+X**, then
click it) and press **Edit** next to one of its messages. The panel shows the
message's MF2 source in every locale, its inputs, variants and markup. Save
(Ctrl+Enter) writes only that entry of the `.ramf2` or `.mf2` file, keeping its
comments and formatting, and the page shows the new text in place. A text that
does not compile shows its `RAXTR` diagnostics and writes nothing; a file that
changed since it was read offers **Reapply my text** or **Use the file's
text**. Editing needs the Translations Vite plugin 0.12 or later in project
mode; with an earlier plugin, Runic Artifex Inspect lists messages without **Edit**.

The page's editing and source data are loopback-only by default. To use them
from another machine, such as a laptop on your Tailscale network, name it with
`runic({ allow })` in `vite.config.ts` or the `RAX_DEV_ALLOW` variable
(addresses, CIDR networks or host names); Translations' editing API
reads the same variable (Translations 0.13 no longer reads
`RAX_TRANSLATIONS_EDIT_ALLOW`). Opening a file in the editor always stays
loopback-only, because it launches the editor on the development machine.
Since SDK `0.21.0` and Translations `0.13.0`, both check `Host` themselves
under `server.allowedHosts: true`, and on Linux a write or an open from
loopback is accepted only from the user who runs the dev server; macOS and
Windows cannot tell local users apart. See
[edit a translation on the page](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/web/vite-plugin-rax/README.md#edit-a-translation-on-the-page),
[Runic Artifex Inspect from another machine](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/web/vite-plugin-rax/README.md#runic-artifex-inspect-from-another-machine)
and [debugging](debugging.md#runic-artifex-inspect).

## One locale for the application

`IRaxApplicationLocale`, which `AddRaxWindowService()` registers, sets one
language for every Window. Windows that set none of their own switch with it,
and Windows opened later start in it. `Follow` binds anything with a
`SetLocaleAsync(locale, cancellationToken)`, such as a Translations
`TranslationContext`, so the C# catalog switches first. The
[multi-window example](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/examples/multi-window/README.md)
registers its catalog that way:

```csharp docs-test=source:examples/multi-window/ProjectServices.cs
// IRaxWindowService, which ProjectViewModel uses to open more Windows, find open documents and ask for an account.
// It also registers IRaxApplicationLocale, the application's language.
services.AddRaxWindowService();
// The C# side of the catalog: menus and other native text. It follows the application's language from its
// creation, before the Windows on every switch; both are singletons, so the subscription lasts as long as the
// application.
services.AddSingleton(provider =>
{
    var translations = TranslationContext.CreateBuilder().AddCatalog(ProjectTextCatalog.Registration).Build();
    provider.GetRequiredService<IRaxApplicationLocale>().Follow(translations.SetLocaleAsync);
    return translations;
});
```

At start it picks `RAX_LOCALE`, else the user's saved choice, else the best
match for the operating system's languages. `DesktopLanguages.Preferred`
(RunicArtifex.Platform) lists those, and `LocaleNegotiation` from Translations
matches each to the catalog's languages, so `de-CH` starts in `de`:

```csharp docs-test=source:examples/multi-window/ProjectServices.cs
var chosen = Supported(requested, "RAX_LOCALE")
    ?? Supported(services.GetRequiredService<SettingsStore>().Load().Language, "the settings")
    ?? LocaleNegotiation.Negotiate(DesktopLanguages.Preferred, translations.SupportedLocales, ProjectTextCatalog.DefaultLocale);
await services.GetRequiredService<IRaxApplicationLocale>().SetLocaleAsync(chosen, cancellationToken);
```

A switch awaits the followers, then moves the Windows, each in a turn of its
model context, then raises `LocaleChanged`. Rebuild native text there, such as
the menu bar, a status icon or notifications; the catalog has already switched:

```csharp docs-test=source:examples/multi-window/Program.cs
locale.LocaleChanged += (_, _) => SetMenuBar();
await provider.StartLanguageAsync(Environment.GetEnvironmentVariable("RAX_LOCALE"));
SetMenuBar();
```

A language switch from the page, or from the menu bar, is a command of the
ViewModel. The page asks for a language; the application owns it:

```csharp docs-test=source:examples/multi-window/ProjectViewModel.cs
ChooseLanguageCommand = ReactiveCommand.CreateFromTask<string>(async (language, token) =>
{
    if (ProjectServices.SupportedLanguage(translations, language) is not { } supported) return;
    await application.SetLocaleAsync(supported, token);
    settings.Save(settings.Load() with { Language = supported });
});
```

- **A Window of its own language.** `IRaxWindowLocale.Locale` returns the
  application's locale while the Window sets none. Setting it pins the Window,
  and `null` follows the application again. Save `OwnLocale`, which is `null`
  while the Window follows, to restore a Window's language later.
- **Failures.** A Window whose update fails does not stop the switch.
  `SetLocaleAsync` then throws an `AggregateException`, and calling it again
  with the same locale retries those Windows.
- **The browser's languages.** With `client-languages/1`,
  `RaxConnection.Languages` lists the preferred languages of the browser that
  connected, so a serve-only or CS-WebUI application can choose from them.
  They are personal data: use them only to choose a language, and don't log
  them. A page opts out with `configureClientLanguages({ send: false })`.
- **C# formatting.** Set `FlowCultureFromLocale` on `RaxWindowOptions` or the
  host options, and the Window's commands, setters, validation, menu commands
  and close guard run with `CurrentCulture` and `CurrentUICulture` of its
  locale. Work started inside such a call keeps that culture; start long-lived
  timers outside it or under `ExecutionContext.SuppressFlow()`.

## The page follows the locale

A page shows the Window's locale. Text references follow it on their own; the
page's own `m.*()` messages render again when the locale resolver reads the
framework's reactive text locale: `useTextLocale()` (React, Vue, Svelte),
`textLocaleSignal()` (Angular) or `textLocales()` (Effect).
`syncDocumentLocale()` keeps `<html lang dir>` on the Window's locale; the
starter templates call it. The translated template's React page connects the
catalog like this:

<!-- prettier-ignore -->
```ts docs-test=template:translations/react/src/translations.ts frontend=react translations=true
export function startTranslations(initialLocale = navigator.language): () => void {
  const locale = createLocaleSource({ initialLocale });
  // Every catalog on the page follows the window's language, also those of component libraries.
  const stopResolver = configureSharedLocaleResolver(locale.getRequestedLocale);
  const stopText = configureTranslatedText({
    ...locale,
    resolve: (reference, language) => resolveTextReference(reference, m, { locale: language }).text,
    direction: localeDirection,
  });
  const stopDocument = syncDocumentLocale();
  return () => { stopDocument(); stopText(); stopResolver(); };
}
```

[Translated text](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Application.Views/README.md#translated-text)
in the Views README has the table for each framework, references of several
catalogs and server rendering.

## Runic Artifex's own text

Runic Artifex shows some text of its own: the messages of the built-in validation
attributes, the errors of number, date and time fields, Linux dialog titles, the
suggested "Untitled" file name, shortcut key names, the error pages of a Runic Artifex
Desktop browser window, the Windows loading title and the standard macOS menus.
Each has a hook for your text: `RaxValidationOptions.TextFor`,
`configureFieldErrorText`, `DesktopPlatformTexts.Current` and
`DesktopHost.SetStandardMenuTitles`.

**`RunicArtifex.Application.Views.Translations`** (NuGet) and
**`@runic-artifex/views-translations`** (npm), new in SDK `0.17.0`, fill all
of them in English and German. They are a Translations library catalog,
`rax-views`, so they switch with your own catalog:

```sh docs-test=commands
dotnet add package RunicArtifex.Application.Views.Translations --version <VERSION>
npm install --save-exact @runic-artifex/views-translations@<VERSION>
```

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Application.Views.Translations/README.md
services.AddRaxWindowService();
services.AddRaxTranslations(options => options.InitialLocale = settings.Language)
    .AddCatalog(AppTextCatalog.Registration, context => new AppText(context));
services.AddRaxViewsTranslations();   // Runic Artifex's own text, in the same context
```

`AddRaxViewsTranslations()` adds the catalog to the shared context, sets
`RaxValidationOptions.TextFor` unless you register your own, and keeps
`DesktopPlatformTexts` in the application's locale. On the page, register the
catalog once in `main.ts`:

<!-- prettier-ignore -->
```ts docs-test=readme:packages/dotnet/RunicArtifex.Application.Views.Translations/README.md
import { configureRaxViewsText, raxViewsCatalog } from '@runic-artifex/views-translations';

configureRaxViewsText();   // field errors, error sentences and shortcut labels in the window's language
const resolveReference = transport.createReferenceResolver([{ transport, messages: m }, raxViewsCatalog]);
```

- **Only English and German.** `ITranslationContext.SupportedLocales` lists
  the locales in which every catalog has its text, so with this package it
  lists at most `en` and `de`. Add an override file for each of your other
  languages, or a language list built from it loses them. The first Window logs
  the missing ones (event 1261).
- **Change single messages** in your `rax.json` with an `overrides` entry for
  the `rax-views` catalog.
- **Process-wide text.** Dialog titles, shortcut labels and the other
  `DesktopPlatformTexts` follow the application's locale, also in a Window with
  a locale of its own. A Windows or in-page menu bar keeps its old key names
  after a switch until you set it again in `LocaleChanged`.
- **CS-WebUI** (since SDK `0.23.0`): its 404 and 500 pages and the
  connection banners of WebUI's bridge ("Failed to connect to the backend
  application") take `DesktopPlatformTexts.Current`, in the window's locale,
  with six new texts in the `rax-views` catalog. WebUI's own Access Denied
  page and its 404 page for a file missing from a web root folder stay
  English.

The
[RunicArtifex.Application.Views.Translations README](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/packages/dotnet/RunicArtifex.Application.Views.Translations/README.md)
covers your own validation texts, the standard macOS menus, use without
dependency injection, and the keys.

## Packages declare their languages

Set `RaxApplicationLocales` in the project file, and `dotnet rax package`
declares the languages in the macOS bundle (`CFBundleLocalizations`, so AppKit's
own panels follow the user's language), the MSIX resources and the Linux desktop
entry and metainfo:

```xml docs-test=skip:project-property
<RaxApplicationLocales>en;de</RaxApplicationLocales>
```

A manifest copied into `packaging/` before SDK `0.17.0` lacks the new fields.
With the property set, packaging then fails with `RAXPKG1006`, which names the
file and the field to add.

## Test the language

`RaxWindowTestHostOptions.Locale` starts a test Window in a locale of its own,
and `ApplicationLocale` starts the application in one for the test.
`host.ApplicationLocale.SetLocaleAsync("de")` switches it. To check the text a
user sees, resolve a reference with the application's `TranslationContext`:

```csharp docs-test=readme:packages/dotnet/RunicArtifex.Application.Views/README.md
TranslationReference status = host.Root.Snapshot().Read(vm => vm.Status);
await translations.SetLocaleAsync("de");   // de.ramf2: saved = {$title} gespeichert.
Assert.Equal("Atlas gespeichert.", translations.Resolve(status).Text);
```

The multi-window example checks that a switch in one Window reaches the
catalog, every Window and the settings:

```csharp docs-test=source:examples/multi-window/Tests/ProjectWindowTests.cs
await _services.StartLanguageAsync("en");
await Assert.That(_first.Content.Locale).IsEqualTo("en");
(await _first.Root.ExecuteAsync(vm => vm.ChooseLanguageCommand, "\"de\"")).ThrowIfFailed();

// The C# catalog switched first, then both Windows; the pages follow their Window's locale.
await Assert.That(_services.GetRequiredService<TranslationContext>().RequestedLocale).IsEqualTo("de");
await Assert.That(_first.Content.Locale).IsEqualTo("de");
await Assert.That(_second.Content.Locale).IsEqualTo("de");
```

In page tests, the mock bridge's `setWindowLocale("de")` pushes a locale, and
`InMemoryBridgeTransport.SetLanguages` sets a test connection's browser
languages. A browser test of a serve-only application runs in German with
`RAX_APPLICATION_SERVE_ONLY=1 RAX_LOCALE=de`.

## Next steps

- [App settings and desktop preferences](../samples/settings.md) saves the
  user's language and theme.
- [Forms and validation](forms-and-validation.md#locale-aware-fields) shows
  number, date and time fields in the Window's locale.
- [Right-to-left layouts](../../desktop/right-to-left.md) covers Arabic and
  Hebrew windows.
