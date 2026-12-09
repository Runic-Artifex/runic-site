<script lang="ts">
  import { resolve } from '$app/paths';
  import ActionLink from '#lib/components/ActionLink.svelte';
  import DocSection from '#lib/components/DocSection.svelte';
</script>

<svelte:head>
  <title>Windows and Views · Runic Artifex</title>
  <meta
    name="description"
    content="Compose typed .NET Windows and Views with generated TypeScript clients, then render them with your chosen frontend."
  />
  <meta property="og:title" content="Windows and Views · Runic Artifex" />
  <meta
    property="og:description"
    content="Compose typed .NET Windows and Views with generated TypeScript clients, then render them with your chosen frontend."
  />
  <meta name="twitter:title" content="Windows and Views · Runic Artifex" />
  <meta
    name="twitter:description"
    content="Compose typed .NET Windows and Views with generated TypeScript clients, then render them with your chosen frontend."
  />
</svelte:head>

<div class="shell">
  <div class="page-head">
    <h1>Compose typed Windows and Views. Render with your frontend.</h1>
    <p class="lede">
      Runic Artifex Application connects explicit .NET Window and View types to
      ordinary TypeScript clients. The frontend owns its component tree; .NET
      owns ViewModel scopes, logical View lifetimes, commands, and operations.
    </p>
    <div class="actions">
      <ActionLink
        variant="primary"
        href={resolve('/guides/[...path]', { path: 'application/tutorial' })}
        >Follow the tutorial</ActionLink
      >
      <ActionLink
        href="https://github.com/Runic-Artifex/sdk/blob/main/packages/dotnet/RunicArtifex.Application.Views/README.md"
        >Read the package guide</ActionLink
      >
    </div>
  </div>
  <div class="doc-sections">
    <DocSection title="Select a Window explicitly">
      <p>
        A partial <code>RaxWindow&lt;TViewModel&gt;</code> declares the logical window
        boundary. Dependency injection owns the Window's ViewModel scope; a host adapter
        supplies native presentation and lifecycle.
      </p>
    </DocSection>
    <DocSection title="Views carry typed context">
      <p>
        A partial <code>RaxView&lt;TViewModel&gt;</code> selects a content
        contract and exposes a typed <code>DataContext</code>. The browser
        acknowledges mount and unmount so .NET can create and dispose logical
        Views as routes change.
      </p>
    </DocSection>
    <DocSection title="Keep rendering in the framework">
      <p>
        The build emits normal TypeScript modules from the compiled .NET
        application. Use them from React, Vue, Svelte, Angular, plain
        TypeScript, or another frontend without adding a framework-owned
        transport layer.
      </p>
    </DocSection>
    <DocSection title="Connect Views to components">
      <p>
        Generated clients share one runtime, <code>@runic-artifex/views</code>,
        which includes a mock Bridge for frontend work without .NET.
        <code>useView</code> in the React, Vue and Svelte packages and
        <code>injectView()</code> in the Angular package connect and dispose a
        client with the component that renders it. Svelte and Angular render the
        selected View with an outlet; the React and Vue outlets and the command
        helpers (<code>useCommand</code>, <code>injectCommand</code>) arrive
        with SDK 0.7.
      </p>
    </DocSection>
    <DocSection title="Use typed commands and writes">
      <p>
        Generated clients expose snapshots, subscriptions, commands, property
        writes, and disposal. Writes return receipts and version conflicts;
        accepted operations stay owned by .NET through a browser reload.
      </p>
    </DocSection>
    <DocSection title="Test both sides without a window">
      <p>
        <code>RunicArtifex.Application.Testing</code> drives the real ViewModels
        and generated Bridges in a .NET test, without a browser or native
        window. Frontend tests run the generated clients against the mock Bridge
        in
        <code>@runic-artifex/views</code>. Typed drivers and generated mocks
        arrive with SDK 0.7.
      </p>
    </DocSection>
    <DocSection title="Compare Window and View patterns">
      <p>
        The first Window introduces a single ViewModel and generated client.
        CommunityToolkit Notes exercises nested content and scoped Views.
        Reactive Notes shows routed ViewModels and multiple logical Views for
        one model.
      </p>
      <div class="actions">
        <ActionLink
          href="https://github.com/Runic-Artifex/sdk/tree/main/examples/first-window"
          >First Window</ActionLink
        >
        <ActionLink
          href="https://github.com/Runic-Artifex/sdk/tree/main/examples/notes-view-first"
          >CommunityToolkit Notes</ActionLink
        >
        <ActionLink
          href="https://github.com/Runic-Artifex/sdk/tree/main/examples/notes-reactive-views"
          >Reactive Notes</ActionLink
        >
      </div>
    </DocSection>
  </div>
</div>
