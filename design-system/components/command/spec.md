# Command

A searchable palette for running commands or jumping to items, built on cmdk.

## Caller decisions

Choose allowed actions, keywords, shortcuts and destinations. Use Combobox for entering a field value.

## Usage

- Use in feature-rich tools for fast navigation and actions: "go to orders", "export to Excel", an order number.
- Use CommandDialog for the global palette. To open it with ⌘K on macOS and Ctrl+K elsewhere, call `useCommandShortcut(() => setOpen(true))` → `Shortcut`. It only opens the palette: while it is open, Ctrl+K stays cmdk's "previous item" and `Escape` closes it. It also works while a Korean keyboard layout is on.
- Don't use it to pick a form value: use Combobox. Don't use it as the only way to reach a feature; the same action needs a visible control elsewhere.
- Group items with CommandGroup `heading`s and keep item text short, verb first for actions.

## Variants

- `inline` — Command placed in the page or a popover → `Default`
- `dialog` — CommandDialog: the same palette in a modal Dialog with no padding → `Dialog`

## Narrow screens

Keep the query and current result visible while the list scrolls. Test empty results and the last keyboard choice.

## States

- `default` — the first matching item is selected (`color.surface.muted`) → `Default`
- `empty` — nothing matches; CommandEmpty shows in `color.fg.subtle` → `Empty`
- `disabled` — CommandItem `disabled`; `color.fg.disabled` text, skipped by the arrow keys and Enter → `Disabled`
- `focus-visible` — the input has focus: a `color.focus` ring, 2px, inset inside the input; the selected item shows where you are in the list → `FocusVisible`
- Hovering an item selects it; it is a pointer interaction, so it has no story.

## Motion

- CommandDialog opens a `still` Dialog: the backdrop and the palette fade (`transition-duration.slow` in, `transition-duration.normal` out) without scaling, because a palette opened many times a day from the keyboard should not move. The inline Command does not animate.
- Nothing moves, so reduced motion changes nothing.

## Accessibility

- Role: the input is `role="combobox"` controlling a `listbox`; items are `option`s with `aria-selected`, inside `group`s labelled by their headings. CommandEmpty renders as a disabled `option`, so the "no results" text is part of the list. CommandSeparator is decorative (`aria-hidden`).
- Keyboard: `Tab` focuses the input. Typing filters the items; while a Korean (or any IME) syllable is being composed the list waits for it to finish (Android keyboards search at every change). `ArrowDown`/`ArrowUp` (or `Ctrl`+`N`/`Ctrl`+`P`, `Ctrl`+`J`/`Ctrl`+`K`) move the selection and skip disabled items; it does not wrap. `Home`/`End` go to the first or last item; `Alt`+`ArrowUp`/`ArrowDown` jump between groups. `Enter` runs the selected item's `onSelect`; an `Enter` pressed while a Korean (or any IME) composition is open only commits the text, and does not reach an `onKeyDown` passed to Command or CommandInput either. In CommandDialog, `Escape` closes the dialog.
- Focus: stays in the input, which shows a 2px `color.focus` ring inset by 2px; the selected item is announced through `aria-activedescendant`. CommandDialog moves focus to the input when it opens and returns it to the element that opened it when it closes.
- Name: pass `label` to Command (cmdk renders it as a visually hidden label for the input), or `label` to CommandDialog, which names both the dialog and the input. The placeholder is not a label. The list is named "Suggestions" by default.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (the list's screen-reader name, "Suggestions"). Pass `labels` with only the entries to change to Command or CommandDialog; a `label` on CommandList wins over it.
- CommandDialog renders its DialogContent `flush` (no padding), so the input and list run to the dialog's edges.

## Spacing

- Command: `radius.lg`, `color.line.default` border.
- CommandInput: height `spacing.control-lg`, horizontal padding `spacing.md`, bottom border `color.line.default`.
- CommandList: `spacing.2xs` padding, up to 18rem tall, then scrolls.
- CommandGroup heading: `spacing.2xs` vertical and `spacing.sm` horizontal padding, `text.label-sm`.
- CommandItem: `spacing.xs` vertical and `spacing.sm` horizontal padding, `spacing.xs` between an icon and the text, `radius.md`.
- CommandEmpty: `spacing.md` vertical and `spacing.sm` horizontal padding. CommandSeparator: `spacing.2xs` above and below.

```pottery-rules
{
  "CommandInput": { "padding": "spacing.md", "height": "spacing.control-lg" },
  "CommandList": { "padding": "spacing.2xs" },
  "CommandItem": { "padding": "spacing.sm", "gap": "spacing.xs" }
}
```
