# Combobox

Use renderOption for custom option content. Keep label as the plain text search key.

A text input that filters a fixed list of options as you type, then picks one, or several with `multiple`.

Use `unstyled` to supply your own visual styles, including visible focus and state cues. Use `classNames` to style individual slots.

## Caller decisions

Group or disable individual options. For remote results, set filter to false and supply status. Use virtualized only with indexed rendering and keyboard scrolling.

Optional `latestOptions` (`--with request`) · Cancel stale searches and ignore late responses. Use `--with only:request` to install it on its own.

Optional `selectionScope` (`--with selection`) · Select enabled options within a scope. Use `--with only:selection` to install it on its own.

Define the allowed values, label identity and single or multiple selection. Use Autocomplete for a free answer, TagsInput for several free entries.

## Usage

For multiple selection choose selectionOrder fixed (default), first or on-reopen. This only reorders the options. Keep free text in Autocomplete when the product accepts entries outside the list.

- Use when there are enough options that search is needed (roughly 10 or more, or names people know by heart).
- Use Select for a short list people scan rather than search, and Autocomplete when values outside the list are allowed.
- Pass `options` as `{ label, value }`; `onValueChange` receives the whole option, or `null` when cleared. To control it, pass `value` as an option or `null`.
- For options from a server, request them in `onInputValueChange(text)` and pass `filter={false}`, so the matches show as the server returned them. It runs whenever the input's text changes, including when a pick fills it. Wait for a pause in typing before requesting.
- With `multiple`, `value` and `defaultValue` are arrays of option values (`string[]`) in the order they were picked, and `onValueChange` receives the new array. Use it to filter a list by several carriers or statuses; for a handful of options people tick rather than search, use Checkbox Group. A chosen value missing from `options` keeps its chip, under the last label seen for it or else the value itself, and stays in the array until it is removed.
- With `name` the chosen value submits with the form around it, one entry per value with `multiple`; `required` stops the submit while nothing is chosen. Inside a Field, its FieldError shows the reason.
- Write `emptyText` as a plain statement of what happened ("No matching carrier").

## Variants

- `single` — one value; the input shows its label → `Default`
- `multiple` — `multiple`; each chosen option is a chip inside the input, before the text, and the list stays open after each pick → `Multiple`

One input style at `spacing.control-md` height (taller when the chips wrap); change the width with `className`.

## Narrow screens

Wrap selected chips. Filter to a different option and then clear the query. Check that the previous selection and the last remove action remain available.

## States

- `default` — empty input with the placeholder → `Default`
- `selected` — `defaultValue` set; the input shows the option's label → `WithValue`
- `open` — the popup lists the options, the selected one checked → `Open`
- `empty` — nothing matches the typed text; `emptyText` shows in `color.fg.subtle` → `Empty`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, not focusable → `Disabled`
- `chips` — `multiple` with values: chips in `color.surface.muted` with `radius.sm`, each with a remove button; they wrap onto more lines when they don't fit → `MultipleWithValue`
- `invalid` — inside an invalid Field the input gets `data-invalid` and a `color.danger.fg` border → `Invalid`
- Hover highlights the pointed option with `color.surface.muted`; it is a pointer interaction, so it has no story.

## Motion

- The list fades in and out over `transition-duration.instant` with `ease.out` and does not move or scale: it opens while the user types, and movement would follow every keystroke.
- Nothing moves, so reduced motion changes nothing.

## Accessibility

- Role: the input has `role="combobox"` with `aria-expanded` and `aria-activedescendant`; the popup is a `listbox` of `option`s (Base UI Combobox). The chevron button opens the list with the pointer and is out of the Tab order (`tabindex="-1"`).
- Keyboard: `Tab` focuses the input. Typing filters the list and opens it. `ArrowDown`/`ArrowUp` open the list and move the highlight. `Enter` picks the highlighted option, fills the input with its label and closes the list. `Escape` closes the list. With `multiple`, `Enter` adds the highlighted option (or removes it, when it is already chosen) and the list stays open; `Backspace` in the empty input removes the last chip; `ArrowLeft` at the start of the input moves focus to the last chip, `ArrowLeft`/`ArrowRight` move between chips and back to the input, and `Backspace` or `Delete` on a chip removes it. An `Enter` pressed while a Korean (or any IME) composition is open only commits the text: it does not pick or remove the highlighted option.
- Focus: stays in the input the whole time, except when the arrow keys move it to a chip; the highlighted option is announced through `aria-activedescendant`. `color.focus` outline, 2px, inset by 1px, on `:focus-visible` only.
- Name: pass `aria-label`, or put the Combobox in a Field with a FieldLabel (Base UI links the label and FieldError to the input). The placeholder is not a label.
- Chips (`multiple`): the row is a `toolbar` named "Selected"; each chip reads its label and "Press Backspace or Delete to remove" (`aria-description`), and its remove button is named "Remove CJ Logistics" and is out of the Tab order, since the keys above do the same. Once something is chosen the input says how many and how to reach them ("2 selected. From the start of the input, press Left Arrow to reach them"). While the list is open, Base UI hides the chips from screen readers along with the rest of the page outside it.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Show options", "No matches", and with `multiple` the names and hints of the chips). Pass `labels` with only the entries to change. `emptyText` replaces "No matches".
- The check on the selected option is an inline SVG hidden from screen readers; `aria-selected` carries the state.

## Spacing

- Chip labels wrap when necessary. Each remove button is a `spacing.lg` square (24px by default).
- Input: height `spacing.control-md`, left padding `spacing.sm`, right padding `spacing.control-md` to clear the chevron button, radius `radius.md`. The chevron button remains a `spacing.control-md` square as chips wrap.
- Popup: `spacing.2xs` vertical padding, `radius.md`, `shadow.menu`, 4px from the input.
- Chips (`multiple`): the input box has `spacing.2xs` left padding and `spacing.3xs` vertical padding; chips are `spacing.2xs` apart, with `spacing.xs` left padding, `spacing.3xs` before the remove button and `radius.sm`.
- Option and empty text: `spacing.xs` vertical and `spacing.sm` horizontal padding, `spacing.xs` between the check and the label.

```pottery-rules
{
  "Combobox": { "padding": "spacing.sm", "height": "spacing.control-md" }
}
```
