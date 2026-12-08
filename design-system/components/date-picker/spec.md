# Date Picker

A form field showing a date, with a Calendar that opens in a popover when pressed.

## Usage

- Use to pick a single date in a form: ship date, due date, a booking day.
- For values that are faster to type, such as a date of birth, use Input. When the calendar should stay on the page, or for a range, use Calendar.
- `value` sets the date shown; `onChange` receives the picked date. Without `value` the picker keeps its own state. Picking a day closes the calendar.
- Dates show in the locale's medium format: `Dec 9, 2026` by default, `2026. 12. 9.` with `locale={ko}`. Write the placeholder as the thing being chosen ("Ship date").

## Variants

None. One trigger style at `spacing.control-md` height; change the width with `className`.

## States

- `default` — no date; the placeholder shows in `color.fg.subtle` → `Default`
- `selected` — a date is set and shown in `color.fg.default` → `WithValue`
- `open` — the calendar is open below the trigger with the chosen date selected → `Open`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, not focusable → `Disabled`
- `invalid` — the border turns `color.danger.fg` inside an invalid Field, or with `invalid`. The trigger is a button, so Field can't mark it invalid for screen readers: pass `invalid` too, which adds `aria-invalid` → `Invalid`
- Hover is not styled on the trigger.

## Accessibility

- Role: the trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded` (Base UI Popover); the popup is a non-modal `dialog` holding the Calendar grid.
- Keyboard: `Tab` focuses the trigger; `Enter` or `Space` opens the calendar. Inside, the Calendar keys apply: arrows move by day and week, `PageUp`/`PageDown` by month, `Home`/`End` to the week's ends. `Enter` or `Space` picks the focused day, closes the calendar and returns focus to the trigger. `Escape` closes without picking.
- Focus: `color.focus` outline, 2px, inset by 1px, on `:focus-visible` only. Opening focuses the chosen date, or today when there is none.
- Name: put the DatePicker inside a Field with a FieldLabel, or pass `aria-label`. In a Field the label names the trigger through `aria-labelledby`, followed by the chosen date ("Ship date Dec 9, 2026"); clicking the label opens the calendar, as pressing the trigger does, and a FieldDescription or FieldError becomes its description. `aria-label` replaces the visible text, so the picker appends the chosen date to it ("Ship date, Dec 9, 2026"); when both are given, `aria-label` wins. The placeholder is not a label.
- Built-in text: the default `placeholder` is "Pick a date", in English; pass one in your product's language, e.g. `placeholder="출고일"`. The calendar's text and the date format follow `locale` (from `react-day-picker/locale`, e.g. `locale={ko}`), English when unset.

## Spacing

- Trigger: height `spacing.control-md`, horizontal padding `spacing.sm`, radius `radius.md`, the calendar icon pushed to the right.
- Popover: `spacing.sm` padding around the Calendar, 6px from the trigger, aligned to its start edge.

```pottery-rules
{
  "DatePicker": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
