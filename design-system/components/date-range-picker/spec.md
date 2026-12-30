# Date Range Picker

`CustomSlots` styles the trigger, portal popup and calendar via `classNames.trigger`, `classNames.popup` and `classNames.calendar`. `className` stays on the root. With `basis` the root is the wrapper. The trigger slot still targets the period button. Presets respect both month bounds and date order.

A form field showing a period, with a popover to pick it from presets, by typing two dates, or on a calendar that moves by month and year.

## Caller decisions

Share bounds and validateRange between calendar and presets. Enable excludeDisabled to inspect interior days. For long intervals consider an indexed availability check.

Define inclusive bounds, valid intervals and what to do with an incomplete range. Use DatePicker for one date.

## Usage

Supply inputFormat with a matching format, parse and placeholder, optionally setting inputMode. Parse returns a local calendar date or null for invalid text. Keep submitted date strings independent of this display convention.

Set `commitOnDismiss={false}` to discard typed drafts on outside dismissal. Escape always discards pending text. Enter, calendar choices and presets stay available. Partial input never replaces a committed range.

- Use for a period that filters or scopes something: orders placed this month, payments in a settlement period, a report's date range.
- For one date use Date Picker. For a period people always type (a contract's start and end in a form), two Inputs may be faster.
- `value` is `{ from, to }`, both ends included, each a `Date` at local midnight, or `null` for none; `onChange` receives the new period, or `null` when cleared. Explicit `value={undefined}` also clears the period. Omit `value` to keep local state starting from `defaultValue`.
- `presets="default"` adds today, yesterday, last 7 days, last 30 days, this month and last month, counted from `today` (the current date in the PotteryProvider's time zone by default). Pass your own list of `{ label, range: (today) => ({ from, to }) }` instead for periods your product uses, such as settlement periods. Without `presets` there are none.
- `fromName` and `toName` submit the two dates as `YYYY-MM-DD`, `required` blocks submitting without a period and leaves out "Clear", and resetting the form brings back `defaultValue`.
- `startMonth` and `endMonth` limit the calendar and the typed dates.
- `basis` puts a list in front of the period that says which date it counts (order date, payment date): `{ options, value, onChange }`. Leave it out when there is only one date the period could mean.
- The trigger writes the period with `formatRange` from `@/lib/format`: `Dec 3 – 9, 2026` in English, the dotted form with `~` (`2026. 12. 3. ~ …`) in Korean. The date inputs read `YYYY-MM-DD`, also `2026.12.9`, `2026/12/09` and `20261209`; they show `YYYY-MM-DD` in every language, so a typed date is never ambiguous.

## Variants

- `presets` — `presets="default"`: the quick periods beside the calendar, or above it on a narrow screen → `Open`
- `no-presets` — no `presets`: the inputs and the calendar only → `NoPresets`
- `custom-presets` — a list of the product's own periods → `CustomPresets`
- `basis` — `basis`: the basis list in front of the trigger → `WithBasis`

## Narrow screens

Keep both endpoints distinguishable when they wrap. Traverse the month boundary, cancel and reopen without silently changing the range.

## States

- `default` — no period; the placeholder shows in `color.fg.subtle` → `Default`
- `selected` — a period is set and shown in `color.fg.default` → `WithValue`
- `open` — the popover is open with the presets, the inputs and the calendar; the chosen preset is `color.primary.subtle` → `Open`
- `typed-error` — a typed date that is not one, or an end before the start, or a date outside the limits: the input gets `aria-invalid` and a `color.danger.fg` message under the inputs; the period does not change → `TypedError`
- `narrow` — a long period wraps in a narrow field so both dates remain visible → `Narrow`
- `basis-narrow` — with `basis`, when the row leaves the trigger less than 13rem beside the list, the trigger wraps under the list at full width, so the placeholder or the period is never cut to a few letters → `BasisNarrow`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, not focusable; the basis list is disabled too → `Disabled`
- `invalid` — the border turns `color.danger.fg` inside an invalid Field, or with `invalid`; pass `invalid` too, which adds `aria-invalid` → `Invalid`
- Hover tints a preset or a day with `color.surface.muted`; it is a pointer interaction, so it has no story.

## Accessibility

- Role: the trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded` (Base UI Popover); the popup is a non-modal `dialog` with the field's name. The presets are a `group` named "Quick periods" of buttons with `aria-pressed` (the one matching the period is pressed). The inputs are text boxes named "Start date" and "End date". The calendar is Calendar's `grid` with a month and a year list in its caption. The basis list is a Select named "Date basis".
- Keyboard: `Tab` focuses the basis list, if any, then the trigger; `Enter` or `Space` opens the popover on the first preset (or the start date input when there are none). `Tab` moves through the presets, the two inputs, the previous and next month buttons and the month and year lists into the grid, then to "Clear" when there is a period. `Enter` on a preset picks it and closes. In the inputs, `Enter` applies the two dates and closes; leaving an input reads it and shows the start in the calendar. In the grid, arrows move by day and week, `PageUp`/`PageDown` by month, `Shift`+`PageUp`/`PageDown` by year; the first `Enter` (or `Space`) starts the period, the second ends it and closes, in either order. `Escape` closes and leaves the period as it was; by default, closing any other way keeps two valid dates typed into the inputs. With the default policy and an unfinished or wrong date the popover stays open once, says what is missing and focuses that input; closing it again discards the text.
- IME: an `Enter` pressed while a Korean (or any IME) composition is open in a date input only commits the text; it does not apply the dates.
- Focus: `color.focus` outline, 2px, inset by 1px, on the trigger's `:focus-visible`; presets, inputs and days have their components' rings. Closing returns focus to the trigger.
- Name: put the picker inside a Field with a FieldLabel, or pass `aria-label`. The name always holds the text the trigger shows (WCAG 2.5.3, Label in Name). In a Field the label names the trigger through `aria-labelledby`, followed by the period or the placeholder; `aria-label` replaces the visible text, so the picker appends the period, or the placeholder when there is none ("Order date, Dec 3 – 9, 2026"; "Order date, Pick a period").
- Errors: a wrong typed date is announced through a polite live region and linked to its input with `aria-describedby`; the message says what to type ("Enter a date like 2026-12-09") or what is wrong ("The end date is before the start date").
- Built-in text: English or Korean (`placeholder`, the preset names, "Start date", "End date", the format hint, the error messages, "Date basis", "Clear"). Pass `labels` with only the entries to change. All of it, the calendar and the trigger's date format follow `locale` (from `react-day-picker/locale`), else the PotteryProvider's or the page's language.

## Spacing

- The trigger has a minimum height of `spacing.control-md`, horizontal padding `spacing.sm`, radius `radius.md`, `spacing.xs` between the text and the calendar icon. The placeholder wraps when it needs more space. The basis list sits `spacing.2xs` before it; the trigger keeps at least 13rem beside it, or wraps under it `spacing.2xs` below.
- Popover: `spacing.sm` padding (Popover `fit`), `spacing.sm` between the presets and the rest and between the inputs, the message and the calendar.
- Presets: `spacing.control-sm` tall ghost buttons, `spacing.2xs` apart, in a column beside the calendar from the `md` breakpoint (48rem) and wrapping in a row above it below that.
- The inputs are `spacing.control-md` tall with `spacing.2xs` on either side of the dash. Below 17rem of available content width they stack without the dash. The popover stays within the viewport. All seven calendar columns fit the available width.

```pottery-rules
{
  "DateRangePicker": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
