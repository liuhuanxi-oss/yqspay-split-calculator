# ADR 0001: Canonical split-calculator styles

Options: retain copied reconciliation CSS plus overriding split.css; rewrite the visual design; or preserve cascade order while deleting foreign components and proven shadowed declarations. Choose the last and format the resulting source for maintenance.

style.css is the only active stylesheet. 34 foreign component rules and seven shadowed declarations were removed. Responsive/interaction contexts remain distinct. split.css contains only a comment because its existing public URL can be used by cached HTML; it is not a second implementation.

A PostCSS/selector AST gate rejects foreign components and duplicate declaration authority within a selector/context. The visual migration probe reads the original 8c1cd51 CSS from Git and swaps original/current CSS on the same DOM. It compares all declared computed properties, geometry and strict screenshot hashes over seven widths/eight states. Capture first requires two consecutive identical screenshots, because original-to-original controls showed one raster line of transient variation. No pixel tolerance or baseline overwrite is used to accept a difference.

Deletion test: removing canonicalization would restore a cross-product cascade with unowned components. No frontend framework, theme system or visual redesign is introduced. Browser acceptance and the public CSS URL contract remain required.

Independent review follow-up: selector-list syntax must not create a separate declaration authority. The checker now keys each top-level AST selector independently, rejecting overlaps and reordered lists. Responsive/pseudo-class contexts remain distinct and have positive fixtures.
