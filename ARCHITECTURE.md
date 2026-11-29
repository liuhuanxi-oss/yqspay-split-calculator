# Split calculator architecture

## Module ownership

| Owner | Authority | Allowed dependencies |
| --- | --- | --- |
| src/core.js | Nonnegative integer-cent parsing, fee modes, allocation, largest-remainder rounding, normalization and result/CSV contracts | Standard JavaScript only; no platform I/O |
| src/app.js | Editable DOM form, last validated result, import lifecycle, browser downloads | Domain |
| bin/split.mjs | CLI arguments, local file reads, exclusive output writes and exit status | Domain and Node built-ins |
| scripts/site-config.mjs | Public paths, MIME types, default development port | Build/server infrastructure |
| src/style.css | Active visual rules | index.html; split.css is a comment-only legacy URL |

Runtime graph: `app -> core <- CLI`. No server, authenticated account store, persistent database, remote cache, retries or shared mutable runtime module exists. Browser forms are the editable source of truth; results are disposable snapshots invalidated on edits. Import validates before replacing the form. Money helper semantics differ from reconciliation's signed refund amounts and must not be merged by name.

## Change boundaries

Change calculations and interchange contracts in core and verify financial/CLI baselines. Change DOM or async lifecycle in app and verify browser flows. Add a runtime module only with explicit ownership and allowed dependency direction in scripts/check-architecture.mjs; the source audit is part of npm test. Add public URLs once in site-config, preserving independently tested existing URLs. Keep buildless deployment and standalone CLI use; no framework/shared package is required.

## Verification

`npm ci`, `npm test`, `npm run build`, `npm run check:architecture`, `npm run check:styles`. Browser acceptance runs against a local server. Strict style comparisons use immutable Git baseline 8c1cd51; the full baseline history is required. Linux Chromium passed all 56 computed-style/geometry/pixel comparisons in CI run 46259241823. Windows Edge screenshot stability remains unproven and is not reported as a pass.
