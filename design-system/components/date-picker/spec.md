# Date Picker

A form field showing a date, with a Calendar that opens in a popover when pressed.

## Usage

- Use to pick a single date in a form: ship date, due date, a booking day.
- For values that are faster to type, such as a date of birth, use Input. When the calendar should stay on the page, or for a range, use Calendar.
- `value` sets the date shown; `onChange` receives the picked date. Without `value` the picker keeps its own state. Picking a day closes the calendar.
- Dates show as `2026. 12. 9.`. Write the placeholder as the thing being chosen ("출고일").

## Variants

None. One trigger style at `spacing.control-md` height; change the width with `className`.

## States

- `default` — no date; the placeholder shows in `color.fg.subtle` → `Default`
- `selected` — a date is set and shown in `color.fg.default` → `WithValue`
- `open` — the calendar is open below the trigger with the chosen date selected → `Open`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, not focusable → `Disabled`
- Hover is not styled on the trigger.

## Accessibility

- Role: the trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded` (Base UI Popover); the popup is a non-modal `dialog` holding the Calendar grid.
- Keyboard: `Tab` focuses the trigger; `Enter` or `Space` opens the calendar. Inside, the Calendar keys apply: arrows move by day and week, `PageUp`/`PageDown` by month, `Home`/`End` to the week's ends. `Enter` or `Space` picks the focused day, closes the calendar and returns focus to the trigger. `Escape` closes without picking.
- Focus: `color.focus` outline, 2px, inset by 1px, on `:focus-visible` only. Opening focuses the chosen date, or today when there is none.
- Name: pass `aria-label`. It replaces the visible text, so the picker appends the chosen date to it ("출고일, 2026. 12. 9."). The placeholder is not a label.

## Spacing

- Trigger: height `spacing.control-md`, horizontal padding `spacing.sm`, radius `radius.md`, the calendar icon pushed to the right.
- Popover: `spacing.sm` padding around the Calendar, 6px from the trigger, aligned to its start edge.

```pottery-rules
{
  "DatePicker": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
