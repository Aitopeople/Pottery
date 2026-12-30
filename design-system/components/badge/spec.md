# Badge

Shows a single status or category in a short word. Always include text so color isn't the only way to tell statuses apart.

## Caller decisions

Optional `Chip` (`--with chip`) · Select or remove a chip with separate controls. Use `--with only:chip` to install it on its own.

Choose the text and meaning of each tone from the product vocabulary. Include a readable label and keep actions separate.

## Usage

Use `unstyled` for caller-owned visuals. Supply visible focus and state cues for interactive controls.

- Use next to a record to show its status (배송 중, 취소) or category (신규). Keep the text to one or two words.
- Pick the tone by meaning, not by look: the same status always gets the same tone across the product.
- Don't use a badge as a control: for an action use Button, for an on/off filter use Toggle.
- Don't use it for a message the user must read: use Alert inline, or Toast for a passing confirmation.

## Variants

`variant` selects soft or outline. `size` selects sm, md or lg.

- `neutral` — the default; drafts, archived or other inactive statuses
- `primary` — new or highlighted items → `Tones`
- `info` — in progress, informational → `Tones`
- `success` — done, paid, delivered → `Tones`
- `warning` — delayed or needs attention → `Tones`
- `danger` — canceled, failed → `Tones`

## Narrow screens

Prefer a concise status and move extra context outside. Check the longest translated state next to its label.

## States

- `default` — a badge has no interactive states → `Neutral`

## Accessibility

- Role: a plain `<span>` with no role; it is read as part of the surrounding text.
- Keyboard: none; a badge is not focusable.
- Focus: none.
- Name: its text. Never rely on the tone alone: the word carries the meaning. If a status changes while the user watches, announce the change elsewhere (a `role="status"` region or Toast); the badge does not.

## Spacing

- Horizontal padding is `spacing.xs`; `spacing.3xs` between an icon and the text.
- Height is fixed at 1.375rem; text is `text.label-sm`.
- Corner radius is `component.badge.radius` (`radius.max`).
- `spacing.xs` between adjacent badges.

```pottery-rules
{
  "Badge": { "padding": "spacing.xs", "gap": "spacing.3xs" }
}
```
