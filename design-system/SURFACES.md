# Surfaces and boundaries

Use [Elevation, typography and interaction](FOUNDATIONS.md) to check visual depth and portal order separately. Compare press, busy and returning focus with matched data. Check 360px touch, 320 CSS px reflow and browser zoom through 200% separately. Use root font stress results for observation in Drift.

Identify what the reader scans or moves as a unit. Start with one cue per boundary. After removing an edge, check that headings, reading order, targets and current state remain clear.

## Choosing a surface

| Question | First choice | Example |
| --- | --- | --- |
| Does the heading and alignment already group the content? | A heading and Stack, or `Card variant="flat"` for existing card parts | Charts, breakdowns and detail sections |
| Is this a region with a different purpose? | One contrasting fill | A filled current plan |
| Are similar rows repeated? | `Item variant="plain"` and space. Add `color.line.subtle` only when long rows are hard to track | Inbox, agenda and table body |
| Can the object move or be compared independently? | A single outline if the fill is insufficient | Tasks, gallery entries and plan options |
| Is content moving or overlapping another layer? | `elevated` or the overlay's own elevation | Dragged card, menu or dialog |

`Item variant="muted"` sets a row apart. Add a check or named state for selection. Start with `Fieldset variant="plain"` to keep the group legend. Avoid nested frames for the same group.

## What a line communicates

- Use `color.line.subtle` between repeated rows and `color.line.default` under a table header or around an object. Both are decorative. Consider an inset line aligned with the content inside a group and a full-width line between groups. Avoid repeating the last edge.
- Keep `color.line.strong` where a control depends on its edge. Use `color.line.interactive` at the start of a selected table row. Both need at least 3:1 against their declared adjacent backgrounds. Pair selection with a check, background or shape.
- Keep `color.focus` for keyboard focus. The usual 2px outline sits 2px outside the target. Use the component's inset treatment if clipped. Two visible lines should carry two distinct meanings, such as a field boundary and focus. Avoid permanent decorative double frames.
- A popover edge locates the panel boundary while the shadow communicates stacking. Use both when they do different jobs. Keep shadows off static sections that only need hierarchy.

## Comparing items in a row

Check [alignment and available width](FOUNDATIONS.md#alignment-and-available-width) when peer titles, values or actions drift. Choose `CardGroup` alignment independently of the `Card` surface. Compare content insets after changing the edges of cards in the same row. Horizontal scroll cues, insertion lines and focus rings communicate interaction. Show each for the duration of its state.

## Review and compatibility

The default light surface matches raised. The dark subtle and raised surfaces also match. Compare fills against the actual parent. Check text, focus, selection and drop targets at 200% browser zoom, at 360px with touch, with the keyboard and in forced colors. Controls must remain usable without shadows.

Omitting the variant preserves the original Card outline and small shadow, and the original Item and Fieldset outlines. Pick a variant explicitly for new screens. Review local edits before updating installed copies that lack the variant. Avoid clearing a shared line token to hide a single frame.

[Color and states](DARK-MODE.md) · [Token definitions](tokens/definitions.json)
