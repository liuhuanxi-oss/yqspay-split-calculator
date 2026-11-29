# ADR 0003: Runtime ownership enforced at development time

## Decision

Keep the existing deep domain module rather than adding service/repository wrappers. `src/core.js` owns exact-cent validation, allocation, rounding, normalized result data and CSV formatting. `src/app.js` owns DOM inputs, the last calculated result, import invalidation and browser file I/O. `bin/split.mjs` owns argument parsing and Node file I/O.

The dependency direction is `browser -> domain <- CLI`. Every runtime JavaScript module under src/bin needs an explicit owner. An Acorn AST check rejects cross-adapter imports, platform references/imports in the domain, unknown/computed external dependencies and cycles. Negative fixtures cover violations; ordinary property names and strings remain valid. This is a development architecture policy, not a security sandbox.

## Alternatives and deletion test

A new application service would only forward `calculate`/`exportCSV` and leak the same complexity back to callers. A cross-repository check package would add release/install coupling to three independently cloned small tools. Retain a local development check instead; do not introduce runtime dependencies or another domain implementation. Regex-only source checks cannot reliably distinguish data strings/comments from executable dependencies.

## Compatibility

No runtime module is moved. Package exports, CLI flags, JSON schema, error messages and financial behavior are unchanged. The existing independent CLI/calculation/browser baselines remain authoritative. `npm test` runs the real source audit and rejection fixtures automatically; `npm run check:architecture` offers a focused check.

Independent review follow-up: the static runtime graph cannot see dependencies hidden by CommonJS loader factories. CLI imports of node:module are now prohibited in favor of literal ES imports; named/namespace/dynamic negative fixtures enforce it. Browser image/file/canvas globals are also explicitly reserved at the domain boundary. These rules enforce declared development architecture rather than claim a security sandbox.
