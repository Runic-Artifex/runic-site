<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<!-- The Runic Application product page used the legacy `runic-toolkit` slug (rax-rename: keep). -->
<svelte:head>
  <title>Runic Artifex Application moved · Runic Artifex</title>
  <meta http-equiv="refresh" content="0;url=/products/application/" />
  <link rel="canonical" href="/products/application/" />
</svelte:head>

<div class="shell page-head">
  <h1>Runic Artifex Application has moved.</h1>
  <p class="lede">
    The Runic Artifex Application product page has a new address.
  </p>
  <p>
    <a href={resolve('/products/[slug]', { slug: 'application' })}
      >Open Runic Artifex Application</a
    >
  </p>
</div>
