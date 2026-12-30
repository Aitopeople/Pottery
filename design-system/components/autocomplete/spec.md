# Autocomplete

A free-text input that suggests matching values while you type.

## Caller decisions

Suggestions keep string identity. Override matching, row content or availability separately.

Choose suggestions and whether to request more. Use Combobox when only listed options are valid.

## Usage

Use `onValueChange` for text and `onQueryChange` to request suggestions on user input after IME composition. For remote matches use `filter={false}`. Optionally install `pottery add combobox --with only:request` and call `latestOptions` once per field. Cancel outstanding work when leaving or clearing the field.

- Use when values outside the suggestions are also allowed: addresses, cities, tags, search terms.
- To pick only from a fixed set, use Combobox. For a short list with no typing, use Select.
- Pass `items` as strings.
- Write `emptyText` as a plain statement ("No matching city"). It only shows while the popup is open with no match; free text is still accepted.
- The text is the value: `value`, `defaultValue` and `onValueChange` work on the input's text (free text included), and `name` submits it with a form.

## Variants

None. One input style at `spacing.control-md` height; change the width with `className`.

## Narrow screens

Check the last suggestion above the software keyboard and retain the typed text after dismissing it.

## States

- `default` — empty input with the placeholder → `Default`
- `open` — the popup lists the suggestions → `Open`
- `empty` — nothing matches the typed text; `emptyText` shows in `color.fg.subtle` → `Empty`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, not focusable → `Disabled`
- `invalid` — inside an invalid Field the input gets `data-invalid` and a `color.danger.fg` border → `Invalid`
- Hover highlights the pointed suggestion with `color.surface.muted`; it is a pointer interaction, so it has no story.

## Motion

- The list fades in and out over `transition-duration.instant` with `ease.out` and does not move or scale: it opens while the user types, and movement would follow every keystroke.
- Nothing moves, so reduced motion changes nothing.

## Accessibility

- Role: `<input role="combobox">` with `aria-autocomplete="list"`, `aria-expanded` and `aria-activedescendant`; the popup is a `listbox` of `option`s (Base UI Autocomplete).
- Keyboard: `Tab` focuses the input. Typing filters the suggestions and opens the list. `ArrowDown` opens the list, then moves the highlight; `ArrowUp` moves it back. Nothing is highlighted until you arrow into the list. `Enter` on a highlighted suggestion fills the input with it and closes the list. `Escape` closes the list and keeps what was typed. An `Enter` pressed while a Korean (or any IME) composition is open only commits the text: it does not pick the highlighted suggestion.
- Focus: stays in the input; the highlighted suggestion is announced through `aria-activedescendant`. `color.focus` outline, 2px, inset by 1px, on `:focus-visible` only.
- Name: pass `aria-label`, or put the Autocomplete in a Field with a FieldLabel (Base UI links the label and FieldError to the input). The placeholder is not a label.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("No suggestions"). Pass `emptyText` to change it.

## Spacing

- Input: height `spacing.control-md`, horizontal padding `spacing.sm`, radius `radius.md`.
- Popup: `spacing.2xs` vertical padding, `radius.md`, `shadow.menu`, 4px from the input.
- Suggestion and empty text: `spacing.xs` vertical and `spacing.sm` horizontal padding.

```pottery-rules
{
  "Autocomplete": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
