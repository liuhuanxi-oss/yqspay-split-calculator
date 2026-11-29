# Split calculator governance progress

Full goal covers all three tools and remains active. This isolated worktree is based on 8c1cd51, branch refactor/site-and-style. Source main has no uncommitted changes. Existing Node baseline: 15/15 tests pass, including CLI, fee modes, rounding, signed-input rejection and 900 varying-order/mode conservation cases.

B04 pending: measure actual stylesheet usage/overrides with browser baselines before removing copied reconciliation rules; preserve all supported responsive layouts and error/empty states.
B05 pending: one public asset/MIME manifest, complete build/serve migration, stale-output exclusion and real HTTP/distribution contract checks.
B06 pending: domain/browser/CLI ownership and cycle guards, preserving public core exports and CLI flags.
B07/B08 pending: input/async lifecycle, environment/error/logging and packaging audit. No authentication, backend account store or remote cache should be invented for this local tool.

Reconciliation draft PR: https://github.com/liuhuanxi-oss/yqspay-reconcile/pull/1
QR draft PR: https://github.com/liuhuanxi-oss/yqspay-qrcode-print/pull/1
Both candidate branches are unmerged; peer review and full-goal acceptance remain pending.

## B05 implementation

Build and serving now import one asset/MIME manifest, with the six existing public URLs preserved. Generated dist is verified to be the exact project output directory and rebuilt cleanly. A real HTTP/build contract seeds obsolete JS and synthetic .env output and verifies only allowed files remain, bytes/MIME/headers match and private paths return 404. Local Node tests pass (19 total including the pending style guard), build passes, and business browser acceptance passes. Independent review/integration pending.

## B04 candidate and verification limits

The candidate stylesheet removes 34 foreign reconciliation component rules and seven provably shadowed declarations, keeps responsive contexts and the public comment-only split.css URL. Original/current style probes compare the same DOM against immutable Git baseline 8c1cd51 over 56 states. Windows Edge control screenshots of the original itself vary at a single raster line; strict consecutive-identical screenshot stabilization can also fail. This is NOT recorded as a visual pass and no pixel tolerance was introduced. An independent Linux Chromium run is required before claiming pixel equivalence. All static CSS checks and 19 Node tests pass; ordinary business browser acceptance passes.
