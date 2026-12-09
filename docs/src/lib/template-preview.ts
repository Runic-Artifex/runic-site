// Renders selected rax-app template files in the browser. The template
// engine's conditional lines and name replacement are reproduced for the
// preview; `dotnet new rax-app` remains the authority for generated files.
import angularApp from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/angular/src/app/app.ts?raw';
import angularIndex from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/angular/src/index.html?raw';
import reactApp from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/react/src/App.tsx?raw';
import reactIndex from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/react/index.html?raw';
import svelteApp from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/svelte/src/App.svelte?raw';
import svelteIndex from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/svelte/index.html?raw';
import sveltekitIndex from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/sveltekit/src/app.html?raw';
import sveltekitPage from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/sveltekit/src/routes/+page.svelte?raw';
import vueApp from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/vue/src/App.vue?raw';
import vueIndex from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/frontends/vue/index.html?raw';
import program from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/Program.cs?raw';
import project from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/RaxWindowApp.csproj?raw';
import views from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/Views.cs?raw';
import services from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/WorkspaceServices.cs?raw';
import viewModels from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/WorkspaceViewModel.cs?raw';
import flake from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/flake.nix?raw';
import windowTests from '../../sources/sdk/tools/RunicArtifex.Application.Templates/content/rax-app/RaxWindowApp.Tests/WorkspaceWindowTests.cs?raw';
import {
  templateReplacements,
  templateSourceName,
  templateSymbols,
  type CreatorSelection,
} from './creator';
import { renderTemplate } from './template-conditions';

export type PreviewFile = {
  readonly path: string;
  readonly language: string;
  readonly content: string;
};

const frontends: Readonly<
  Record<string, { app: [string, string, string]; index: [string, string] }>
> = {
  react: {
    app: ['Frontend/src/App.tsx', 'tsx', reactApp],
    index: ['Frontend/index.html', reactIndex],
  },
  vue: {
    app: ['Frontend/src/App.vue', 'vue', vueApp],
    index: ['Frontend/index.html', vueIndex],
  },
  svelte: {
    app: ['Frontend/src/App.svelte', 'svelte', svelteApp],
    index: ['Frontend/index.html', svelteIndex],
  },
  sveltekit: {
    app: ['Frontend/src/routes/+page.svelte', 'svelte', sveltekitPage],
    index: ['Frontend/src/app.html', sveltekitIndex],
  },
  angular: {
    app: ['Frontend/src/app/app.ts', 'ts', angularApp],
    index: ['Frontend/src/index.html', angularIndex],
  },
};

export function previewFiles(
  name: string,
  version: string,
  selection: CreatorSelection,
  csWebUiVersion: string = version,
): PreviewFile[] {
  const frontend = frontends[selection.frontend] ?? frontends.react;
  const symbols = templateSymbols(selection);
  const replacements = templateReplacements(selection, name);
  const render = (content: string) =>
    replacements.reduce(
      (text, [token, value]) => text.replaceAll(token, value),
      renderTemplate(content, symbols)
        .replaceAll(templateSourceName, name)
        .replaceAll('__RAX_NUGET_VERSION__', version)
        .replaceAll('__RAX_CSWEBUI_NUGET_VERSION__', csWebUiVersion),
    );
  return [
    { path: 'Program.cs', language: 'csharp', content: render(program) },
    {
      path: 'WorkspaceServices.cs',
      language: 'csharp',
      content: render(services),
    },
    { path: 'Views.cs', language: 'csharp', content: render(views) },
    {
      path: 'WorkspaceViewModel.cs',
      language: 'csharp',
      content: render(viewModels),
    },
    { path: `${name}.csproj`, language: 'xml', content: render(project) },
    {
      path: frontend.app[0],
      language: frontend.app[1],
      content: render(frontend.app[2]),
    },
    {
      path: frontend.index[0],
      language: 'html',
      content: render(frontend.index[1]),
    },
    // The optional test project, added by --tests.
    ...(symbols.tests === 'true'
      ? [
          {
            path: `${name}.Tests/WorkspaceWindowTests.cs`,
            language: 'csharp',
            content: render(windowTests),
          },
        ]
      : []),
    // The optional Nix flake, added by --nix (withNix: not with --library).
    ...(symbols.withNix === 'true'
      ? [{ path: 'flake.nix', language: 'nix', content: render(flake) }]
      : []),
  ];
}
