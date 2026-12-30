# Select

`CustomMarks` supplies its own trigger, popup and highlight styles with `unstyled`. Set `triggerIcon` and `itemIndicator` to decorative content or `null`. Selection, labels and keyboard behavior stay on the control.

Use renderOption for custom option content. Keep label as the plain text search key.

Forward a label via id or aria-labelledby and a hint via aria-describedby. Use option.description for supplementary text. Keep labels distinct without it.

Picks one value from a list that opens in a popup.

Use `unstyled` to supply your own visual styles, including visible focus and state cues. Use `classNames` to style individual slots.

## Caller decisions

Set group on adjacent options to give them a shared heading.

Provide option labels, values, ordering, availability and initial selection. Specify the empty choice and how changes affect dependent values.

## Usage

`renderValue(value, option)` formats the closed trigger. A controlled value can outlive a page of options. Look up a saved label when `option` is undefined. Keep `renderOption` independent for the open list.

- Use when there are 5 or more options or screen space is tight. For 4 or fewer, consider RadioGroup.
- When the list is long enough that people need to search it, use Combobox. When values outside the list are allowed, use Autocomplete.
- `name` submits the chosen value with the form around it, and `required` stops the submit while nothing is chosen.
- On mobile-first screens or for very long plain lists, NativeSelect gives the platform picker.
- Write the placeholder as the thing being chosen ("Order status"), not an instruction.

## Variants

`size` sets the minimum trigger height (sm, md or lg). Long values wrap.

## Narrow screens

Keep the chosen value identifiable with the popup closed. Open near an edge and check the longest option, last option and keyboard return.

## States

- `default` — no value yet, the placeholder shows in `color.fg.subtle` → `Default`
- `selected` — a value is chosen; the trigger shows its label → `WithValue`
- `open` — the popup lists the options, the selected one checked, with a disabled option → `Open`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; renders `data-disabled`, 50% opacity, not focusable
- `invalid` — inside an invalid Field (`data-invalid`), or with `aria-invalid`, the trigger's border turns `color.danger.fg`; in forced colors it is dashed → `Invalid`
- Hover tints the trigger with `color.surface.subtle` and the pointed option with `color.surface.muted`; it is a pointer interaction, so it has no story.

## Motion

- The list fades in over `transition-duration.fast` with `ease.out`. Placed above or below the trigger, it also grows from `motion.scale-enter` out of the trigger and slides `motion.offset-enter` away from it. Opened over the trigger with the selected item lined up (`data-side="none"`, Base UI's default with a mouse), it only fades, so the item stays where the trigger showed it. It leaves faster, over `transition-duration.instant`.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) it only fades.

## Accessibility

- Role: the trigger is a `<button>` with `role="combobox"` and `aria-expanded`; the popup is a `listbox` of `option`s (Base UI Select). The selected option has `aria-selected`.
- Keyboard: `Tab` focuses the trigger. `Enter`, `Space`, `ArrowDown` or `ArrowUp` open the list. In the list, `ArrowDown`/`ArrowUp` move the highlight, `Home`/`End` jump to the first or last option, and typing a letter jumps to the next option that starts with it. `Enter` or `Space` picks the highlighted option and closes the list. `Escape` closes without changing the value. Disabled options can be highlighted but not picked.
- Focus: `color.focus` ring, 2px, on `:focus-visible` only. Opening moves focus into the list onto the selected option; closing returns it to the trigger.
- Name: pass `aria-label`, or put the Select inside a Field with a FieldLabel. The placeholder is not a label.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Select"). Pass `placeholder` with only the entries to change.

## Spacing

- The trigger has a minimum width of 10rem or the available width, whichever is smaller. The selected value or placeholder wraps to show all its text when space is tight.
- Trigger: minimum height `spacing.control-md`, horizontal padding `spacing.sm`, `spacing.sm` between the value and the chevron, radius `component.select.radius`.
- Popup: `spacing.2xs` vertical padding, `radius.md`, `shadow.menu`, 4px from the trigger.
- Option: `spacing.xs` vertical and `spacing.sm` horizontal padding, `spacing.xs` between the check and the label.

```pottery-rules
{
  "Select": { "padding": "spacing.sm", "gap": "spacing.sm", "height": "spacing.control-md", "border-radius": "component.select.radius" }
}
```
