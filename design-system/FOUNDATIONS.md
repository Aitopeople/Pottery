# Elevation, typography and interaction

Start with what the person must find and do. Apply [surfaces](SURFACES.md) and [dark mode](DARK-MODE.md) together. Roles inherit project overrides of their source shadow or text size. A direct override of a role takes precedence.

## Elevation and portals

| Context | Surface and edge | Shadow default | Interaction to inspect |
| --- | --- | --- | --- |
| Body, repeated rows | Parent, alignment, space | None | Add a divider only for tracking |
| Independent card | Raised, one edge | None for outlined | Stable position before and after moves |
| Moving card | Floating, same corners | shadow.drag → md | Drop, retry and keyboard move |
| Popover, options | Floating, one edge | shadow.menu → md | Hit-test the options |
| Modal, sheet, drawer | Floating over scrim | shadow.modal → lg | Containment and focus return |
| Tooltip | Inverse surface and text | shadow.hint → sm | Same explanation on hover and focus |
| Toast | Inverse with status text | shadow.notice → lg | Occlusion, dismissal, duplicate announcements |

Visual depth follows surface and shadow. Within one stacking context, use layer.menu 10, layer.hint 20 and layer.notice 50. Check portal parents, mounting order, transform, isolation and clipping before raising z-index. Keep corners consistent as an object moves. Check essential edges and focus without shadows in forced colors.

Open the role picker in the member invitation dialog. Check pointer access to its first option. Escape closes the list and returns focus to the picker. A second Escape closes the modal and returns focus to Invite. Exercise recovery after a failed board move and cancellation after a calendar conflict. For nested menus and toasts, test the uppermost layer first.

## Hierarchy, icons and direction

- In Typography → Roles, compare text.page-title, text.section-title, text.field-label, text.caption, text.table-header and text.numeric. Heading ranks follow document structure. Wrap Korean at word boundaries first, allow long identifiers to break anywhere, and keep currency units readable. End-align comparison columns with tabular figures. Check logical spacing and reading order in RTL.
- Choose spacing.icon-sm, md or lg for small indicators (12px), field controls (16px) or main navigation (20px). Start at a 1.5-unit stroke at 16px. Check optical centering and stroke weight at actual size. Hide decoration, name icon-only controls and mirror directional glyphs selectively.

## Input and states

1. At default zoom on coarse pointers, target spacing.touch (44px) for primary actions and month navigation, text.entry (16px) for entry. Set viewport and pointer independently. Measure constrained seven-column date cells separately. Keep desktop compact density independent.
2. Inspect selected, pending and disabled controls in Button → StateMatrix. Preserve press feedback without motion through primary fill or an inset ring. Block repeated submission while preserving focus and legibility. Pair selection and errors with words or symbols.
3. Keep identifiers, status, value and actions together for order, return and invoice lookup. Retain an identifiable scrolling table for column comparison. Label chart series and check state and focus contrast for each brand in both schemes.
4. Match data, locale, viewport, pointer, text scale and scheme for comparisons. Compare saved and draft themes on one code version. Capture versions from separate installs. Distinguish static loading from a delayed request. Record automated findings, visual differences and human approval separately.
