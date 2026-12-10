<script lang="ts">
  import { resolve } from '$app/paths';
  import DocSection from '#lib/components/DocSection.svelte';

  let { data } = $props();
  const t = $derived(data.tables);
  const sdk = 'https://github.com/Runic-Artifex/sdk/blob/v0.25.0';
  const description =
    'Move a project to the Runic Artifex names of SDK 0.25, Translations 0.17 and Command Line 0.16: rax migrate, the steps it leaves, and every former name with its replacement.';
</script>

<svelte:head>
  <title>The Runic Artifex rename · Runic Artifex</title>
  <meta name="description" content={description} />
  <meta
    property="og:title"
    content="The Runic Artifex rename · Runic Artifex"
  />
  <meta property="og:description" content={description} />
  <meta
    name="twitter:title"
    content="The Runic Artifex rename · Runic Artifex"
  />
  <meta name="twitter:description" content={description} />
</svelte:head>

<div class="shell">
  <div class="page-head">
    <h1>Move a project to the Runic Artifex names.</h1>
    <p class="lede">
      Runic Artifex SDK 0.25.0, Runic Artifex Translations 0.17.0 and Runic
      Artifex Command Line 0.16.0 rename every package, namespace, tool,
      template, build name, diagnostic code, environment variable and file name.
      The tables below list each former name with its replacement.
    </p>
  </div>
  <div class="doc-sections">
    <DocSection title="Why the names changed" id="why">
      <p>
        The rename is made once, before 1.0, while the users are few. It gives
        the packages a NuGet prefix that can be reserved, one identity across
        NuGet, npm and the editor stores, and the long name in code as well.
        Registry IDs, namespaces and assemblies take the long form
        <code>RunicArtifex</code>; commands, files, type prefixes, build names,
        diagnostic codes, variables and wire names take the short form
        <code>rax</code>, <code>Rax</code> or <code>RAX</code>. Apart from the
        names, the SDK's 0.25 changes no API besides Views protocol 5.
      </p>
      <p>
        The packages under their former names stay on nuget.org for exact
        restores, but are deprecated and unlisted. The repositories moved to
        <code>Runic-Artifex/sdk</code>, <code>translations</code>,
        <code>command-line</code>, <code>editors</code> and
        <code>site</code>; GitHub redirects the former addresses. Pages of this
        site that moved redirect to their new address.
      </p>
    </DocSection>

    <DocSection title="Run rax migrate" id="migrate">
      <p>
        <code>migrate</code>, a command of the core tool, rewrites a project
        from 0.24 to the new names: package references and versions, the tool
        manifest, <code>using</code> directives and public types, build names,
        diagnostic codes, Translations catalogs and <code>package.json</code>.
        Commit first, then run it from the solution root:
      </p>
      <pre class="code-block"><code
          >dnx RunicArtifex.Tool@0.25.0 migrate --dry-run
dnx RunicArtifex.Tool@0.25.0 migrate</code
        ></pre>
      <p>
        Review its report, restore, build and commit. The tool's README
        describes every file kind, option and exit code:
        <a
          href={`${sdk}/tools/RunicArtifex.Tool/README.md#migrate-a-project-to-the-runic-artifex-names`}
          rel="external">Migrate a project to the Runic Artifex names</a
        >.
      </p>
    </DocSection>

    <DocSection title="The steps migrate leaves to you" id="hand-steps">
      <ul>
        <li>
          Raise <code>Microsoft.Extensions.DependencyInjection</code> to 10.0.15
          or later where the restore reports <code>NU1605</code>; the 0.24
          template pinned 10.0.14.
        </li>
        <li>
          Install npm dependencies once without a frozen lock file, so the lock
          file names the renamed packages, and commit it.
        </li>
        <li>
          Install the renamed templates and global tools (tables below), and
          rename what the report lists in scripts, CI, environment variables
          outside the project and Nix expressions.
        </li>
        <li>
          Update the editor extensions, Runic Artifex DevKit, to <a
            href="https://github.com/Runic-Artifex/editors/releases/tag/v0.25.0"
            rel="external">0.25.0</a
          >: it runs the <code>rax</code> tool and reads the new settings and command
          IDs. DevKit 0.24's IDs keep working through 1.0.x, and DevKit 0.25 still
          works with a 0.24 project.
        </li>
      </ul>
      <p>
        The SDK's upgrade guide has each step with its details:
        <a href={`${sdk}/docs/migration-1.0.md#from-024-to-025`} rel="external"
          >From 0.24 to 0.25</a
        >.
      </p>
    </DocSection>

    {#snippet rows(
      list: {
        old: string;
        new: string;
        [key: string]: string | number | undefined;
      }[],
      extra?: string,
    )}
      <div class="rename-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Former name</th>
              <th scope="col">New name</th>
              {#if extra}<th scope="col">{extra}</th>{/if}
            </tr>
          </thead>
          <tbody>
            {#each list as row (`${row.old}→${row.new}`)}
              <tr>
                <td><code>{row.old || '–'}</code></td>
                <td><code>{row.new || '(removed)'}</code></td>
                {#if extra}<td>{row[extra.toLowerCase()] ?? ''}</td>{/if}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/snippet}

    <DocSection title="NuGet packages" id="packages">
      {@render rows(t.packages, 'Product')}
    </DocSection>
    <DocSection title="npm packages" id="npm">
      <p>
        The <code>@runic-artifex</code> scope stays; the Vite plugins change
        their names, and the SDK plugin's function is <code>rax()</code>.
      </p>
      {@render rows(t.npm)}
    </DocSection>
    <DocSection title="Tools and commands" id="tools">
      {@render rows(t.tools, 'Note')}
    </DocSection>
    <DocSection title="Templates" id="templates">
      <p>The template package is in the NuGet table; its short names change.</p>
      {@render rows(t.templates, 'Note')}
    </DocSection>
    <DocSection title="Files and formats" id="files">
      {@render rows(t.files, 'Note')}
    </DocSection>
    <DocSection title="Diagnostic prefixes" id="diagnostics">
      <p>
        Every diagnostic code keeps its number and takes the
        <code>RAX</code> prefix of its area.
      </p>
      {@render rows(t.diagnosticPrefixes, 'Count')}
      <details>
        <summary>All {t.diagnostics.length} diagnostic codes</summary>
        {@render rows(t.diagnostics)}
      </details>
    </DocSection>
    <DocSection title="MSBuild properties, items and targets" id="msbuild">
      <p>
        The packages report a former name that a project still sets as a build
        error that names the replacement.
      </p>
      <details>
        <summary>All {t.msbuild.length} public build names</summary>
        {@render rows(t.msbuild, 'Kind')}
      </details>
    </DocSection>
    <DocSection title="Environment variables" id="environment">
      <p>
        Every variable that started with the former prefix starts with
        <code>RAX_</code>. A former variable that is still set while its new
        name is not is reported as an error.
      </p>
      <details>
        <summary>All {t.environment.length} variables</summary>
        {@render rows(t.environment, 'Note')}
      </details>
    </DocSection>
    <DocSection title="Public types" id="types">
      <p>
        Namespaces take the long form; types with the former prefix take
        <code>Rax</code>. The <a href={resolve('/api')}>API reference</a> shows the
        0.25 names.
      </p>
      <details>
        <summary>All {t.types.length} renamed type and member names</summary>
        {@render rows(t.types)}
      </details>
    </DocSection>
    <DocSection title="Repositories" id="repositories">
      {@render rows(t.repositories)}
    </DocSection>
  </div>
</div>

<style>
  .rename-table {
    overflow-x: auto;
    margin-block: 1rem;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.92rem;
  }

  th,
  td {
    padding: 0.4rem 0.6rem;
    border-bottom: var(--rule);
    text-align: left;
    vertical-align: top;
  }

  td code {
    overflow-wrap: anywhere;
  }

  details > summary {
    cursor: pointer;
    margin-block: 0.75rem;
  }
</style>
