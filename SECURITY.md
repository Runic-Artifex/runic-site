# Security policy

## Reporting a vulnerability

Report vulnerabilities privately through
[GitHub private vulnerability reporting](https://github.com/Runic-Artifex/site/security/advisories/new)
(**Security** > **Report a vulnerability**). Do not open a public issue, pull
request or discussion for an unfixed vulnerability.

Include the affected page or URL, the browser and operating system, reproduction
steps, and the impact you observed. We acknowledge reports as soon as we can,
keep you informed while we investigate, and credit you in the advisory unless
you prefer otherwise.

## Supported versions

Only the currently deployed sites are supported: the marketing site at
`runic-artifex.eu` and the documentation portal at `docs.runic-artifex.eu`,
both built from `main`.

## Scope

This repository covers the two static sites, their build scripts and the
published Translations schema mirror under `runic-artifex.eu/schemas/`. Report
vulnerabilities in the Runic Artifex packages and tools to their own repositories:
[sdk](https://github.com/Runic-Artifex/sdk/security),
[command-line](https://github.com/Runic-Artifex/command-line/security) and
[translations](https://github.com/Runic-Artifex/translations/security).
The schemas themselves are owned by the translations repository.

The required `verify` workflow runs `bun audit --audit-level=high` for the
marketing site on every pull request and push to `main`. The documentation
workflow runs the same audit for `docs/`, but only when `docs/` or its workflow
changes. The weekly
[dependency audit workflow](.github/workflows/dependency-audit.yml) audits both
lockfiles regardless of changes. Workflow actions are pinned to full commit
SHAs.
