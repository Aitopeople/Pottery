# Date Picker

`CustomSlots` styles the trigger, portal popup and calendar via `classNames.trigger`, `classNames.popup` and `classNames.calendar`. `className` stays on the root.

A form field showing a date, with a Calendar that opens in a popover when pressed.

## Caller decisions

Share date limits between the calendar and the optional native directInput. Choose day content via calendarProps. Convert time zones in the application.

Choose the allowed dates, calendar conventions and stored date semantics. Use DateRangePicker for an interval.

## Usage

formatValue changes the closed label independently of the native date field. Set closeOnSelect to false when the calendar should remain open after choosing.

- Use to pick a single date in a form: ship date, due date, a booking day.
- For values that are faster to type use Input. For a range, use Date Range Picker; when the calendar should stay on the page, Calendar.
- The caption has a month list and a year list (`captionLayout="dropdown"`, the default), so a date years away, such as a date of birth or a contract start, is two choices instead of dozens of month steps. The year list spans `startMonth` to `endMonth`: 100 years back to 10 years ahead by default; narrow it to the dates that make sense (a ship date: this year and next). `captionLayout="label"` shows the month as text, for dates that are always near.
- `value` controls the displayed date. Pass `value={undefined}` to clear it. Omit `value` to keep local state and use `defaultValue` for an initial date. `onChange` receives the selection. Picking a day closes the calendar; pressing the chosen day again keeps it. "Clear" under the calendar removes the date, unless the picker is `required`.
- `name` submits the date as `YYYY-MM-DD`, `required` blocks submitting without one, and resetting the form brings back `defaultValue`.
- Dates show in the language's medium format: `Dec 9, 2026` in English, `2026. 12. 9.` in Korean. A chosen day is a calendar date, so the time zone never moves it. Write the placeholder as the thing being chosen ("Ship date").

## Variants

None. The trigger has a minimum height of `spacing.control-md`. Set its width with `className`.

## Narrow screens

Test an edge trigger with the calendar open. Keep the displayed date, selected day and return focus consistent after a month change.

## States

- `default` — no date; the placeholder shows in `color.fg.subtle` → `Default`
- `selected` — a date is set and shown in `color.fg.default` → `WithValue`
- `open` — the calendar is open below the trigger with the chosen date selected → `Open`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, not focusable → `Disabled`
- `invalid` — the border turns `color.danger.fg` inside an invalid Field, or with `invalid`. The trigger is a button, so Field can't mark it invalid for screen readers: pass `invalid` too, which adds `aria-invalid` → `Invalid`
- Hover is not styled on the trigger.

## Accessibility

- Role: the trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded` (Base UI Popover); the popup is a non-modal `dialog` with the field's name, holding the Calendar grid.
- Keyboard: `Tab` focuses the trigger; `Enter` or `Space` opens the calendar. Inside, the Calendar keys apply: arrows move by day and week, `PageUp`/`PageDown` by month, `Shift`+`PageUp`/`PageDown` by year, `Home`/`End` to the week's ends. `Shift`+`Tab` from the grid reaches the year list, then the month list: native selects named "Choose the Year" and "Choose the Month", changed with the arrow keys. `Enter` or `Space` picks the focused day, closes the calendar and returns focus to the trigger. `Escape` closes without picking.
- Focus: `color.focus` outline, 2px, inset by 1px, on `:focus-visible` only. Opening focuses the chosen date, or today when there is none.
- Name: put the DatePicker inside a Field with a FieldLabel, or pass `aria-label`. In a Field the label names the trigger through `aria-labelledby`, followed by the visible text: the chosen date ("Ship date Dec 9, 2026"), or the placeholder while there is none ("Ship date Pick a date"), so the name always holds what is seen (WCAG 2.5.3); clicking the label opens the calendar, as pressing the trigger does, and a FieldDescription or FieldError becomes its description. `aria-label` replaces the visible text, so the picker appends the chosen date, or the placeholder, to it ("Ship date, Dec 9, 2026"), unless the label already says it (`aria-label="Ship date"` with `placeholder="Ship date"`); when both are given, `aria-label` wins. The placeholder is not a label: it is read after the label.
- The month and year lists are native `<select>`s laid invisibly over their labels, so screen readers and the keyboard get a real select while the caption keeps the calendar's type; their focus ring is on the label (`:has(:focus-visible)`).
- Built-in text: the default `placeholder` is "Pick a date", or "날짜 선택" in Korean, and `labels={{ clear }}` changes "Clear" ("지우기"). The text, the calendar and the date format follow `locale` (from `react-day-picker/locale`), else the PotteryProvider's or the page's language.

## Spacing

- Trigger: minimum height `spacing.control-md`, horizontal padding `spacing.sm`, radius `radius.md`, the calendar icon pushed to the right.
- Popover: `spacing.sm` padding around the Calendar, 6px from the trigger, aligned to its start edge.
- Month and year lists: `spacing.control-sm` tall, `spacing.xs` horizontal padding, `radius.md`, `spacing.3xs` apart and between each label and its chevron.

```pottery-rules
{
  "DatePicker": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
