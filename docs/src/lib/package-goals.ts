// Minimal package compositions for common goals. Every package must be in the
// active SDK catalog (tests/package-goals.test.mjs), so the install commands
// come from the same release as the full inventory.
import { guideHref } from './guide-paths';

export type GoalPackage = {
  readonly name: string;
  /** Why or when the package is needed. */
  readonly note: string;
};

export type PackageGoal = {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly packages: readonly GoalPackage[];
  readonly guide:
    | { readonly route: '/getting-started'; readonly label: string }
    | { readonly href: string; readonly label: string };
};

export const packageGoals: readonly PackageGoal[] = [
  {
    id: 'new-app',
    title: 'Start a new desktop app',
    summary:
      'The creator asks for a frontend, package manager, host and ViewModel library, then runs the template. The generated project references every package it needs.',
    packages: [
      {
        name: 'RunicArtifex.Create',
        note: 'Guided creator; runs without installing.',
      },
      {
        name: 'RunicArtifex.Application.Templates',
        note: 'The rax-app template, for dotnet new.',
      },
    ],
    guide: { route: '/getting-started', label: 'Getting started' },
  },
  {
    id: 'existing-app',
    title: 'Add Windows and Views to an existing app',
    summary:
      'Reference one host adapter in the .NET project and the shared runtime plus your framework binding in the frontend.',
    packages: [
      {
        name: 'RunicArtifex.Application.Views.CsWebUi',
        note: 'Host adapter for a browser or WebView window, or:',
      },
      {
        name: 'RunicArtifex.Application.Views.Desktop',
        note: 'Host adapter for Runic Artifex Desktop native windows, with:',
      },
      {
        name: 'RunicArtifex.Desktop.NativeServer',
        note: 'Serves Runic Artifex Desktop pages without ASP.NET Core; RunicArtifex.Desktop.Kestrel instead for an app that uses ASP.NET Core.',
      },
      {
        name: 'RunicArtifex.Application.Views.ReactiveUI',
        note: 'Only for ReactiveUI ViewModels.',
      },
      {
        name: 'RunicArtifex.Tool',
        note: 'dotnet rax dev and doctor.',
      },
      {
        name: '@runic-artifex/views',
        note: 'Runtime for the generated TypeScript clients.',
      },
      {
        name: '@runic-artifex/react',
        note: 'Or @runic-artifex/vue, @runic-artifex/svelte, @runic-artifex/angular.',
      },
    ],
    guide: {
      href: guideHref('application/existing-app.md'),
      label: 'Add Runic Artifex to an existing app',
    },
  },
  {
    id: 'wpf-navigation',
    title: 'Adopt navigation in WPF',
    summary:
      'Keep native Views and existing ViewModels while adopting the shared navigation engine, WPF hosts and idiomatic MVVM commands.',
    packages: [
      {
        name: 'RunicArtifex.Navigation.Wpf',
        note: 'Native hosts and dispatcher context; includes RunicArtifex.Navigation.',
      },
      {
        name: 'RunicArtifex.Navigation.ReactiveUI',
        note: 'Only for ReactiveUI observable and command helpers; choose the .Reactive flavor for System.Reactive.',
      },
    ],
    guide: {
      href: guideHref('application/migrations/wpf-incremental.md'),
      label: 'Adopt Runic Artifex incrementally in WPF',
    },
  },
  {
    id: 'wpf-web-view',
    title: 'Replace one WPF View with a web View',
    summary:
      'Embed a web presentation in the existing WPF shell and retain the same application-owned model, services and navigation entry.',
    packages: [
      {
        name: 'RunicArtifex.Application.Views.Wpf',
        note: 'Child WebView2 host; includes the Desktop bridge.',
      },
      {
        name: '@runic-artifex/views',
        note: 'Shared browser runtime; add the binding for your frontend framework.',
      },
    ],
    guide: {
      href: guideHref('application/migrations/wpf-incremental.md'),
      label: 'Migrate individual Views',
    },
  },
  {
    id: 'test',
    title: 'Test Windows and Views',
    summary:
      'Drive the real ViewModels and generated Bridges without a browser or native window. Frontend tests use the mock Bridge in @runic-artifex/views.',
    packages: [
      {
        name: 'RunicArtifex.Application.Testing',
        note: 'In the .NET test project.',
      },
    ],
    guide: {
      href: `${guideHref('application/tutorial/README.md')}#7-test-the-window-and-the-frontend`,
      label: 'Testing in the tutorial',
    },
  },
  {
    id: 'desktop',
    title: 'Open native windows and use platform services',
    summary:
      'Runic Artifex Desktop hosts embedded WebViews in native windows; the platform packages add file dialogs, notifications, appearance and inhibition.',
    packages: [
      {
        name: 'RunicArtifex.Desktop',
        note: 'Native windows and embedded WebViews.',
      },
      {
        name: 'RunicArtifex.Desktop.NativeServer',
        note: 'Serves the pages of its windows without ASP.NET Core; or RunicArtifex.Desktop.Kestrel.',
      },
      {
        name: 'RunicArtifex.Platform',
        note: 'Platform service contracts; add the RunicArtifex.Platform.* adapter for each operating system.',
      },
    ],
    guide: {
      href: guideHref('desktop/host-selection.md'),
      label: 'Choose a desktop host',
    },
  },
  {
    id: 'assets',
    title: 'Embed and serve a frontend',
    summary:
      'Pack a frontend build into the executable and serve it from ASP.NET Core or a Runic Artifex Desktop window.',
    packages: [
      {
        name: 'RunicArtifex.Assets',
        note: 'Archive, manifest and build integration.',
      },
      {
        name: 'RunicArtifex.Assets.AspNetCore',
        note: 'Serve from ASP.NET Core, or:',
      },
      {
        name: 'RunicArtifex.Assets.Desktop',
        note: 'Serve in a Runic Artifex Desktop window.',
      },
    ],
    guide: {
      href: guideHref('assets/README.md'),
      label: 'Embed and serve assets',
    },
  },
];
