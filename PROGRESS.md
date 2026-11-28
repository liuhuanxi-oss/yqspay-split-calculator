# Split calculator governance progress

Full goal covers all three tools and remains active. This isolated worktree is based on 8c1cd51, branch refactor/site-and-style. Source main has no uncommitted changes. Existing Node baseline: 15/15 tests pass, including CLI, fee modes, rounding, signed-input rejection and 900 varying-order/mode conservation cases.

B04 pending: measure actual stylesheet usage/overrides with browser baselines before removing copied reconciliation rules; preserve all supported responsive layouts and error/empty states.
B05 pending: one public asset/MIME manifest, complete build/serve migration, stale-output exclusion and real HTTP/distribution contract checks.
B06 pending: domain/browser/CLI ownership and cycle guards, preserving public core exports and CLI flags.
B07/B08 pending: input/async lifecycle, environment/error/logging and packaging audit. No authentication, backend account store or remote cache should be invented for this local tool.

Reconciliation draft PR: https://github.com/liuhuanxi-oss/yqspay-reconcile/pull/1
QR draft PR: https://github.com/liuhuanxi-oss/yqspay-qrcode-print/pull/1
Both candidate branches are unmerged; peer review and full-goal acceptance remain pending.
