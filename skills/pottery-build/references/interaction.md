# Actions and inputs

Start with the interaction, then choose its presentation. Examples illustrate one composition. Keep the requested look, local state and existing accessible controls when they fit.

## Choose by outcome

A search box can accept free text, choose an allowed ID, filter a collection or run a command. Compare Autocomplete, Combobox, FilterBar and Command by the result the caller needs. A plain input or an independent SearchField can be sufficient. If a domain phrase misses, try the smaller action or a public name. Missing search results leave custom work open.

Use Foundations for shared values and Components for public behavior. In `pottery info <name> --json --brief --spec`, optional `guidance` links related capabilities by ID. Patterns describe decisions such as who owns a draft after navigation. Links are independent options. Preserve the user’s layout, existing theme decisions and local alternatives. Never install an entire pattern to use one feature.

A legend can link series, a compact trend can stand alone, and rows can give exact values. When combining them keep units, missing values and time windows consistent. Follow the selected feature’s dependencies. Use existing evidence for the affected behavior. Observe intentional visual differences separately from lost input or unreachable controls.

## Actions

Decide what should stand out separately from what the button contains. Button defaults to filled `primary`. Options include tinted `soft`, outlined `secondary`, transparent `ghost`, accent `text` and destructive `danger`. A secondary task can be quiet text, a filled control or an outline. No mix or quota is expected.

Consider repetition at the scale readers see. A boundary can clarify an isolated command yet compete with the data across many rows. A quiet action, a named icon or a stronger recovery can each fit. Keep peers alike when their jobs are alike. Separate the current status from what happens next, such as “Paused” beside “Resume”. Name the record and distinguish a row from a selection or the entire result. A toggle can keep a stable label with aria-pressed. A command whose label changes can describe the next action instead.

Place artwork before or after the label as children. For a lone icon, combine `iconOnly` with an accessible name and any appropriate emphasis. Keep focus visible and label repeated actions with their context. Use default PotteryIcon, custom art or local styling. A navigation link can keep its link semantics.

Treat the glyph, control and distance to its neighbors separately. Start with PotteryIcon sm for indicators (12px), md for inline or dense actions (16px), lg for standalone controls (20px) and xl for large actions (24px). A local named Lucide icon can use size-icon-lg directly. Match peers by role and optical weight. Respect explicit numeric sizes, logos, charts and custom art through children, slots or scoped PotteryIcons. When a logo resembles a toggle, try anchoring the toggle to the region it controls. A shortcut can use KbdShortcut with an ordered keys array and a subtle or plain variant. Keep each visible key readable, register the real shortcut and preserve the control name. Return focus to a stable control when the selected result disappears.

## How much to replace

Use Button targetSize independently of size. Auto follows the primary pointer. Touch or spacious reserves 44 or 48px around the surface. Surface follows the control when space is managed locally. Keep neighboring actions separate. In dense rows, fit the hit box inside the row or move secondary actions. Keep the heading, label and trigger legible before tightening gaps.

Keep what fits. Change size, layout, a slot or a class independently. For example, rounded corners on a soft Button can use className. For a new surface, Button's `variant="custom"` retains target size, icon geometry, keyboard focus and loading cues. Supply color, hover and pressed feedback locally. Full artwork or other bespoke targets may benefit from `unstyled` and caller-owned size, focus and feedback. These are options, not steps to run through.

A gallery might pair RadioGroup or native radios with NumberField and show a total derived from both values. Keep the accessible name aligned with the visible action. For art with embedded text, distinguish the artwork description from an action such as “Enlarge Summer Tide”. Hide duplicate decoration only. Use a single localized string when setting a React document title.

## Independent behavior

Check `pottery info <name> --api --json` and the installed types. Add just the modules needed. For example `pottery add combobox --with selection,request` supports scoped selection and stale request cancellation. Either module works alone. `pottery add badge --with only:chip` installs the interactive chip on its own.

- Select groups known options. Combobox selects IDs or an option. Autocomplete keeps typed text. For remote matches turn off client filtering, keep loading separate and decide which results bulk actions affect. An external virtual list owns indexed rendering and keyboard scrolling.
- Control Tree expansion separately from selection. Propagate only through loaded nodes where intended. Use fixed-height windows where rows fit. Prefer ordinary lists for variable-height or independently tabbable content.
- Share calendar constraints with direct entry or presets. Choose whether a blocked day inside a range matters. Preserve local clock input separately from application time zone conversion.
- Stepper can revisit available stages and retain errors. Keep persistence and validation in the page. Connect upload limits separately from per-file transport and retry actions.
- ItemList, Chip, SearchField, TabsScroll and Rating work independently. Sidebar rails, toast placement, Carousel controls and SimpleGrid column flow are optional. Preserve reading order.

When investigating a repeated pattern, the dashboard’s optional Button usage view separates declared variants and estimated borders in mounted rows. Treat counts as context. Reuse existing evidence for unchanged paths. Inspect changed transitions in context. Styling differences alone need no new checks.

## Combining controls

Start from the interaction. Inspect `pottery info <name> --api --json` when you need its modules. For a combination, preview only the requested parts, for example `pottery add context-menu --with check,submenu --dry-run --json`. The host, appearance and action order remain product choices. Keep native links and custom controls available.

- For a custom focus target, use Field's standard association or `useFieldParts`. Reveal a hidden step before moving focus from ErrorSummary. Choose the top layer's dismissal and a surviving return target. A local portal is optional.
- Separate typing, selection and persistence. Keep IME text out of remote requests until composition ends. `latestOptions` can be installed alone with `pottery add combobox --with only:request`. Keep the submitted filter snapshot distinct from later edits. Invalidate a disclosure when identity or permission changes.
- Use the same permission and ordering decisions for a pointer move and a menu command. Check or radio items and submenus can be used independently. Preserve action order when changing visibility.
- Label an unknown value or time honestly. Choose supporting visuals, citations and attachments separately. Keep stable keys and use `historyKey` for older messages prepended while reading.

Reuse relevant evidence from the affected flow. These choices require no new page template, visual quota or additional review pass.

## AI revisions

Use `ai-label` for visible, localized attribution beside the actual output, such as one field, cell or paragraph. Match generated, assisted and edited wording to known origin. Keep a human edit distinguishable from the original. Use a transient generating signal only while work is active. Color, animation and icons are optional.

Choose `--with explanation` to open real sources, limitations and scope without triggering a sort, selection or submission. Keep the explanation reachable beside a disabled control. Use `--with only:revision` for useAIRevision without visual components. Key it by record and source version. Cancel stale requests and stop the transport separately. Keep candidates separate from edited values until an explicit choice. Restoring the accepted source, accepting a suggestion and authorizing an external action are distinct. Preserve any review the task requires. Do not infer permission or legal compliance from a label.

For stage icons, pass an `icons` map or add `--with icons` for `aiLabelIcons()`. Keep the words visible with reduced motion. Put sources and guidance in AIExplanation. For a stream, call the current ticket's `preview(accumulatedValue)` and resolve only the final value. With `--with revision,proposal,actions`, pass the same revision to AIProposal and place AIRevisionActions where needed. Choose the allowed actions and focus destination locally. Use Message or Timeline for replies or activity when they fit.

## Small additions

Search for FieldCount or FieldWarning when guidance is independent of validity, Pagination when totals are unknown, and useTabDismiss or useHeaderSpace for contextual navigation. Compose Toolbar batch actions with explicit IDs, keeping all-matching operations with the server. CopyButton reports real write results. Choose an existing pattern when useful and adapt the layout freely. Reuse the relevant test or preview without adding a review step for each option.
