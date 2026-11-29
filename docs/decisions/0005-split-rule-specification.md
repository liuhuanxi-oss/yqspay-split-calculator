# ADR 0005: One split-rule specification for core and browser

The core and app separately maintained participant/name limits and supported participant kinds; fee choices lived separately in HTML. splitRules in core is now the immutable authority for the existing 50-participant limit, 80-character name limit, fee-mode choices and participant-kind choices. Core validation and browser controls/limit hints consume it. Duplicated option markup, browser arrays and limit literals were deleted; no schema factory or UI-specific domain service was added.

The public package gains only additive metadata. Existing exports, mode/kind IDs, option order/defaults/titles, financial calculations, normalized JSON and error wording remain unchanged. Strict string enum validation is retained, including rejection of prototype property names and objects with custom coercion. The browser derives maxLength, add-button bounds, import bounds and the visible limit from the same authority. The CLI already invokes core and needs no new path.

Keeping UI limits in HTML or a separate app config would continue multi-file business-rule edits. A new schema library would add runtime machinery to simple, stable rules. The domain metadata is a deepening of the existing core interface: removing it would spread the same constraints back to its callers.

Independent tests preserve the original option IDs and 50/51 and 80/81 boundaries, including strict enum rejection. Actual browser acceptance verifies titles/order, maxLength, displayed limit, importing 50 participants and removing/re-adding at the limit. All 26 Node tests, functional browser and async-state browser checks pass locally; strict style comparisons remain in Linux CI.
