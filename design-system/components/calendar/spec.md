# Calendar

A month grid for picking a single date or a range, built on react-day-picker.

## Caller decisions

Choose allowed dates, selection mode and locale. Use DatePicker for a date input with a popup.

## Usage

- Use when dates are laid out on the page: a booking screen, a shipping schedule, a range filter that stays open.
- For the version that opens from an input in a form, use Date Picker. For dates that are faster to type, such as a date of birth, use Input.
- Pass react-day-picker props as they are: `mode`, `selected`, `onSelect`, `disabled`, `defaultMonth`, `numberOfMonths`. Outside days are shown by default.
- `captionLayout="dropdown"` with `startMonth` and `endMonth` puts a month and a year list in the caption, styled to match (Date Picker and Date Range Picker use it).

## Variants

- `single` — `mode="single"`, one date → `Default`
- `range` — `mode="range"`; the ends use `color.primary.default`, the days between `color.primary.subtle` → `Range`

## Narrow screens

Check the longest month name, seven aligned day columns and focus when changing months at the edge.

## States

- `default` — a month with one selected day in `color.primary.default`. An underline identifies selected dates even in forced colors → `Default`
- `disabled` — days matched by `disabled` are 50% opacity in `color.fg.disabled`, cannot be picked and are skipped by the arrow keys → `Disabled`
- `focus-visible` — focus ring on the focused day after keyboard focus → `FocusVisible`
- Today is bold in `color.primary.fg`; days from the next and previous month are `color.fg.subtle`. Both depend on the date, so they have no story of their own.
- Hover tints a day or a month button with `color.surface.muted`; it is a pointer interaction, so it has no story.

## Accessibility

- Role: each month is a `grid` named by its month ("2026년 12월"); days are `<button>`s whose names start with the number shown on them, then read the full date and state ("7, Monday, December 7th, 2026, selected"; "7, 2026년 12월 7일 월요일, 선택됨"). Starting with the visible number lets speech input users say what they see (WCAG 2.5.3, Label in Name): no date format holds the bare number as a word, since English writes "7th" and Korean "7일". Screen readers hear the number twice; that is the cost. The month caption is a polite live region, so changing months is announced. Weekday headers are hidden from screen readers; the day names carry the weekday.
- Keyboard: `Tab` goes to the previous and next month buttons, then into the grid on the selected day (or today); only one day is in the Tab order. `ArrowLeft`/`ArrowRight` move a day, `ArrowUp`/`ArrowDown` a week, `Home`/`End` to the start or end of the week (the week starts on the locale's first day; Sunday in both English and Korean), `PageUp`/`PageDown` a month, `Shift`+`PageUp`/`PageDown` a year. `Enter` or `Space` selects the focused day. Disabled days are skipped.
- Day buttons and the previous and next month buttons show a 2px `color.focus` ring with a 2px offset on `:focus-visible`. `autoFocus` focuses the selected day (or today) on mount.
- Name: the grid and day names come from react-day-picker's locale. Give the surrounding region a heading or label when the calendar's purpose isn't obvious.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (month and weekday names, "Go to the Previous Month", "Today, …"). "Today" is the date in the PotteryProvider's time zone. For another language pass `locale` from `react-day-picker/locale`, e.g. `locale={ja}`; pass react-day-picker's `labels` to change only the screen-reader text.

## Spacing

- Days and weekday headers share the available width equally across seven columns. Their minimum height is `spacing.control-md`. Days use `radius.md` and month buttons are `spacing.control-sm` squares.
- The caption is at least `spacing.control-sm` tall and wraps between the month buttons. Leave `spacing.sm` between the caption and the grid; `spacing.md` between months when `numberOfMonths` is more than 1.

```pottery-rules
{
  "Calendar": { "gap": "spacing.md" }
}
```
