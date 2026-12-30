# Time Field

A time input with separate parts for the hour, minute and, on a 12-hour clock, AM/PM. Type into each part or choose values with the clock button.

## Caller decisions

Use minuteRounding to preserve a typed minute, floor it to the step or apply a custom rule. Keep time zone and date conversion in the calling application.

Choose clock format, permitted times, time zone meaning and precision. Use DatePicker for a calendar day.

## Usage

Use `id` for an error link to the group and `aria-describedby` for supporting text. The value is a local clock reading. Combine it with a calendar date and explicit zone in product code, including how to handle ambiguous or skipped times.

- Use for a time of day in a form: a pickup time, an opening hour, when a notice goes out.
- For a date and a time together, put a Date Picker and a Time Field side by side. For a duration (2 h 30 min) use Number Field; for a few fixed slots people scan, use Select or Radio Group.
- `value` is `"HH:mm"` on a 24-hour clock ("09:05", "21:30") whatever the clock shown, or `null`; `onChange` receives it once every part is filled, and `null` when a part is cleared. Without `value` the field keeps its own state. `name` submits the same text in a form, `required` blocks submitting until every part is filled, and resetting the form brings back `defaultValue`.
- `hourCycle` is `12` (with AM/PM) or `24`. By default it follows the language (`locale`, else the PotteryProvider's or the page's): `Intl` gives English and Korean readers a 12-hour clock, with 오전/오후 before the hour in Korean. Pass `hourCycle={24}` for operations screens that write times on a 24-hour clock.
- `minuteStep` (1 by default) is how far the arrow keys move the minute; a typed minute is rounded down to it ("52" with a step of 15 is 45). Use it when only some minutes are valid, such as 15-minute pickup slots.

## Variants

- `hour-12` — the default in English and Korean: hour 1–12 and AM/PM → `WithValue`
- `hour-24` — `hourCycle={24}`: hour 0–23, no AM/PM → `Hour24`
- `minute-step` — `minuteStep={15}` → `MinuteStep`

## Narrow screens

Keep related time segments together. Check hour, minute, day period and the popup trigger with enlarged text.

## States

- `picker-open` — the clock button opens one Select per part, in reading order. Changes apply immediately. Choose Empty to clear a part. Done closes the picker and returns focus to the clock → `PickerOpen`
- `default` — every part empty, showing `––` in `color.fg.subtle` → `Default`
- `selected` — a time is set and shown in `color.fg.default` → `WithValue`
- `focus-visible` — the box has the focus ring and the focused part is `color.primary.subtle` → `FocusVisible`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, no part focusable → `Disabled`
- `invalid` — the border turns `color.danger.fg` inside an invalid Field, or with `invalid`, which adds `aria-invalid` to every part → `Invalid`
- Pressing the box outside a part focuses the first empty part; it is a pointer interaction, so it has no story.

## Accessibility

- The clock button follows the last part in the tab order. The picker uses the same labels and minute step as the keyboard controls. Override its button names with `labels.choose` and `labels.done`.
- Role: the field is a `group` with a `spinbutton` per part, each with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext` ("9", "05", "PM"; "Empty" for an empty part). The colon is hidden from screen readers.
- Keyboard: each part is one Tab stop. Digits type into the focused part and move to the next once no other digit could follow ("9" for an hour on a 12-hour clock; "1" waits for "12"); a two-digit number that does not fit starts again from its last digit. `ArrowUp`/`ArrowDown` step the part and wrap round (the minute by `minuteStep`); `Home`/`End` go to its first and last value. On AM/PM, `ArrowUp`/`ArrowDown` switch it and `A` or `P` set it, by the key's position (`event.code`), so they work with a Korean layout on. `Backspace` or `Delete` clears a part, and `Backspace` on an empty part goes back one; `ArrowLeft`/`ArrowRight` move between parts.
- Focus: `color.focus` outline, 2px, inset by 1px, around the box while any part has focus (`:focus-within`), and the focused part in `color.primary.subtle`. `autoFocus` focuses the first part.
- Name: put the Time Field in a Field with a FieldLabel, which names the group through `aria-labelledby` and focuses its first empty part when pressed, or pass `aria-label`; a FieldDescription or FieldError describes the group. Each part is named by its own label ("Hour", "Minute", "AM/PM").
- IME: the parts are not text inputs, so no composition opens in them and Enter does nothing; there is nothing to guard.
- Built-in text: in the current language, English or Korean (`hour`, `minute`, `period`, `am`, `pm`, `empty`, `choose` and `done`). Pass `labels` with only the entries to change.

## Spacing

- Box: minimum height `spacing.control-md`, leading padding `spacing.sm`, trailing padding `spacing.3xs` beside the clock, radius `radius.md`, `spacing.3xs` between parts.
- Part: at least 24px square (WCAG 2.5.8 target size, for touch), `spacing.3xs` horizontal padding and `radius.sm`, so the focused part's tint clears its digits; digits are tabular, so a part keeps its width as it changes.

```pottery-rules
{
  "TimeField": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
