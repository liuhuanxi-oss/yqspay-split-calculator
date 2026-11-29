# Split calculator governance progress

Full goal covers all three tools and remains active. This isolated worktree is based on 8c1cd51, branch refactor/site-and-style. Source main has no uncommitted changes. Existing Node baseline: 15/15 tests pass, including CLI, fee modes, rounding, signed-input rejection and 900 varying-order/mode conservation cases.

B04 implemented and verified in Linux Chromium: canonical stylesheet, ownership checks and all 56 strict computed-style/geometry/pixel comparisons pass. Windows Edge capture stability remains unproven. Peer review/integration pending.
B05 implemented and verified: one asset/MIME manifest, migrated build/serve and independent HTTP/distribution contracts; committed as 6f1b58f. Peer review/integration pending.
B06 implemented and locally verified: domain/browser/CLI ownership and cycle guards; public core exports and CLI flags unchanged. 25 Node tests, focused AST audit and build pass. Peer review/integration pending.
B07/B08 pending: input/async lifecycle, environment/error/logging and packaging audit. No authentication, backend account store or remote cache should be invented for this local tool.

Reconciliation draft PR: https://github.com/liuhuanxi-oss/yqspay-reconcile/pull/1
QR draft PR: https://github.com/liuhuanxi-oss/yqspay-qrcode-print/pull/1
Both candidate branches are unmerged; peer review and full-goal acceptance remain pending.

## B05 implementation

Build and serving now import one asset/MIME manifest, with the six existing public URLs preserved. Generated dist is verified to be the exact project output directory and rebuilt cleanly. A real HTTP/build contract seeds obsolete JS and synthetic .env output and verifies only allowed files remain, bytes/MIME/headers match and private paths return 404. Local Node tests pass (19 total including the pending style guard), build passes, and business browser acceptance passes. Independent review/integration pending.

## B04 candidate and verification limits

The candidate stylesheet removes 34 foreign reconciliation component rules and seven provably shadowed declarations, keeps responsive contexts and the public comment-only split.css URL. Original/current style probes compare the same DOM against immutable Git baseline 8c1cd51 over 56 states. Windows Edge control screenshots of the original itself vary at a single raster line; strict consecutive-identical screenshot stabilization can also fail. This is NOT recorded as a visual pass and no pixel tolerance was introduced. An independent Linux Chromium run is required before claiming pixel equivalence. All static CSS checks and 19 Node tests pass; ordinary business browser acceptance passes.

## Latest verified evidence

B04/B05 draft PR: https://github.com/liuhuanxi-oss/yqspay-split-calculator/pull/1 at 05b2992. CI run https://github.com/liuhuanxi-oss/yqspay-split-calculator/actions/runs/46259241823 passed 19 tests, build, functional browser acceptance and every one of 56 strict style comparisons. The prior requirement for an independent Linux run is satisfied; this does not prove Windows screenshot stability. Production deployment was skipped because this is a draft PR.

B06 adds only a development-time AST policy and architectural ownership documentation (ADR 0003). The baseline source graph already has the desired deep domain boundary, so no forwarding wrapper or runtime module migration is justified. Six source-policy tests plus 19 existing tests pass locally. Independent peer review is still pending; automated CI is not peer review.

## B07: split import lifecycle

Actual Edge reproduction confirmed an older import's finally block cleared a newer pending file selection, despite generation checks protecting result data. Cleanup now checks the selected File identity before resetting its own input. Five controlled state scenarios and the original business browser acceptance pass; all 25 Node tests and build pass. The new state suite is included in Linux CI. No schema/financial/CLI changes. ADR 0004 records ownership, behavior and why a new state abstraction was rejected. Independent review/integration remain pending.

## B07: canonical split rules

Core now owns immutable limits and fee/participant choices in splitRules. Core validation, app controls/add-button behavior and the HTML limit hint all consume it; old option markup, browser lists and repeated 50/80 literals were removed. Public IDs/order/defaults/titles and strict input-type/error behavior remain intact. All 26 Node tests, business browser checks (including 50-party import/remove/re-add, option titles/order and name maxlength) and controlled async-state checks pass locally. ADR 0005 documents alternatives and deletion test. Earlier B06/import lifecycle commit e6f7db6 passed Linux CI run 46260123618; the new specification batch still needs its own CI evidence.

## B10: actual packed-consumer acceptance

New test/package.test.js packs the actual seven-file archive, installs it offline in an isolated temporary consumer with development dependencies omitted, verifies the npm command shim and imports the package by its public name. It checks exact-cent sample outputs, normalized JSON round trip, CSV, installed CLI help/stdout/file output and the additive rule metadata. Only the intended runtime package is installed. All 27 Node tests pass locally; this new head still needs Linux CI. No npm publication occurred. The preceding canonical rule batch 64584b5 passed full Linux CI 46260837676, including business/state browser suites and all 56 strict style comparisons.

## Independent review remediation

Read-only review reproduced two validation gaps: overlapping selector lists evaded duplicate declaration checks, and node:module/createRequire could hide CLI-to-browser edges. Styles now key declarations per individual AST selector; local runtime loader factories are explicitly rejected. New negative/positive fixtures pass. The shared domain image/file API gap is also closed. Package acceptance now invokes the installed yqspay-split command through offline npm exec rather than a hard-coded bin script. All 30 Node tests pass locally; runtime algorithms/CSS are unchanged. Independent follow-up and new full Linux CI are pending.

## Final isolated delivery

Independent reviewer follow-up confirmed both initial P2 findings closed and reported no further concrete issue. It independently passed 12 nonwriting tests, including selector overlap/order/whitespace and additional CommonJS loader entry counterexamples. Actual installed command execution is now tested through offline npm exec. Final code 7eef6e1 passed Linux CI 46263114612: 30 Node tests, build, full business/state browser acceptance and all 56 strict computed-style/geometry/pixel comparisons. The same 30 Node tests pass locally on Windows. No code changed after this review/CI; this final batch updates documentation only.

The full three-repository acceptance matrix and completed task pool are maintained in reconciliation draft PR #1 under docs/governance-acceptance.md, docs/governance-review.md and docs/governance-backlog.md. All five cross-repository independent review findings are closed; total 70 Node tests pass. Current high-value governance is converged. Original main remains clean at 8c1cd51. Windows Edge strict screenshot capture stability remains a documented verification limit, not a claimed pass. User instruction excludes merging/publication; this draft remains unmerged with no release or production deployment.
