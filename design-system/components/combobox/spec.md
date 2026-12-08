# Combobox

A text input that filters a fixed list of options as you type, then picks one.

## Usage

- Use when there are enough options that search is needed (roughly 10 or more, or names people know by heart).
- Use Select for a short list people scan rather than search, and Autocomplete when values outside the list are allowed.
- Pass `options` as `{ label, value }`; `onValueChange` receives the whole option, or `null` when cleared.
- Write `emptyText` as a plain statement of what happened ("No matching carrier").

## Variants

None. One input style at `spacing.control-md` height; change the width with `className`.

## States

- `default` — empty input with the placeholder → `Default`
- `selected` — `defaultValue` set; the input shows the option's label → `WithValue`
- `open` — the popup lists the options, the selected one checked → `Open`
- `empty` — nothing matches the typed text; `emptyText` shows in `color.fg.subtle` → `Empty`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, not focusable → `Disabled`
- `invalid` — inside an invalid Field the input gets `data-invalid` and a `color.danger.fg` border → `Invalid`
- Hover highlights the pointed option with `color.surface.muted`; it is a pointer interaction, so it has no story.

## Motion

- The list fades in and out over `transition-duration.instant` with `ease.out` and does not move or scale: it opens while the user types, and movement would follow every keystroke.
- Nothing moves, so reduced motion changes nothing.

## Accessibility

- Role: the input has `role="combobox"` with `aria-expanded` and `aria-activedescendant`; the popup is a `listbox` of `option`s (Base UI Combobox). The chevron button opens the list with the pointer and is out of the Tab order (`tabindex="-1"`).
- Keyboard: `Tab` focuses the input. Typing filters the list and opens it. `ArrowDown`/`ArrowUp` open the list and move the highlight. `Enter` picks the highlighted option, fills the input with its label and closes the list. `Escape` closes the list.
- Focus: stays in the input the whole time; the highlighted option is announced through `aria-activedescendant`. `color.focus` outline, 2px, inset by 1px, on `:focus-visible` only.
- Name: pass `aria-label`, or put the Combobox in a Field with a FieldLabel (Base UI links the label and FieldError to the input). The placeholder is not a label.
- Built-in text: English by default (the chevron button's name "Show options", `emptyText` "No matches"). To show it in another language, pass `labels` with only the entries to change, for example `labels={{ open: "목록 열기" }}`, and pass `emptyText`.
- The check on the selected option is an inline SVG hidden from screen readers; `aria-selected` carries the state.

## Spacing

- Input: height `spacing.control-md`, left padding `spacing.sm`, right padding `spacing.xl` to clear the chevron button, radius `radius.md`. The chevron button is `spacing.control-md` wide.
- Popup: `spacing.2xs` vertical padding, `radius.md`, `shadow.md`, 4px from the input.
- Option and empty text: `spacing.xs` vertical and `spacing.sm` horizontal padding, `spacing.xs` between the check and the label.

```pottery-rules
{
  "Combobox": { "padding": "spacing.sm", "height": "spacing.control-md" }
}
```
