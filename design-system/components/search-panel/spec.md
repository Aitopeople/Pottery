# Search Panel

The condition panel on top of a back-office list: each condition's label in a column beside its controls, with Search and Reset under them. `SearchField` is one condition; `MultiValueInput` takes many values at once, such as order numbers pasted from a spreadsheet, and says how many it read.

## Usage

- Use above a list that people narrow with several conditions at once and then search, as in a Korean seller center or admin console: a period, a list of order numbers, statuses, a keyword. The list changes when Search is pressed, not on every change.
- With one or two conditions that apply as soon as they change, use PageShell's `filters` row with the controls on their own instead.
- The page holds every condition's value (with `useTableQuery`'s `setFilters` from `@/lib/table-query`, or its own state). `onSearch` hands them to what loads the list; `onReset` puts them back to the page's defaults. The panel holds no values and never fetches.
- Use `MultiValueInput` where people look up many records by their numbers. Pass `max` when the server takes a limited number per search.
- Put the conditions people use most first. Use `collapsible` when the panel is tall and the list matters more once the search is set.
- Don't put Search and Reset elsewhere on the page, and don't add a second Search button inside a field.

## Variants

- `variant="filled"` → `Filled`. Group filters above a table on `color.surface.subtle` without a frame or inner rules.

- `collapsible` — a header toggle (the `title` label) shows and hides the conditions; open at first unless `defaultOpen={false}` → `Collapsible`
- `columns-2` — `columns={2}`: two fields per row from `lg` up; a field with `wide` takes the whole row. Use it for many short conditions → `TwoColumns`

## States

- `default` — every condition shown, nothing searched yet → `Default`
- `collapsed` — `collapsible` and closed: only the header and its toggle show → `Collapsed`
- `values-read` — MultiValueInput with values: the line under it says how many it read ("4 values") → `ValuesRead`
- `pasted` — a pasted column with a repeat: it reads each value once and says how many repeats it left out ("4 values, 1 duplicate left out") → `Pasted`
- `too-many` — more values than `max`: the line turns `color.danger.fg` and says the limit, and the input is `aria-invalid`. The panel still searches; the page decides whether to → `TooMany`
- `searched` — after Search: `onSearch` ran and the page says what it searched → `Searched`
- `reset` — after Reset: `onReset` put the page's defaults back, and MultiValueInput's text follows its new value → `ResetAfterChanges`
- An empty MultiValueInput shows a hint in place of the count: how to separate values.
- Hover is the Buttons' and the toggle's own.

## Narrow screens

- Below `md` each field is one column: the label above its controls. Controls in a field wrap onto more lines as they need.
- Below `md` Search and Reset share the panel's width; from `md` they sit centered under the conditions.

## Accessibility

- Role: the panel is a `<form role="search">`, a search landmark named by `title` ("Search filters" by default).
- Labels: a field with one control is that control's label. MultiValueInput takes its field's label on its own; for another control pass `htmlFor` with the control's `id`. A field with several controls is a `group` named by its label; give each of those controls its own name too (`aria-label="From"`).
- Keyboard: `Tab` moves through the toggle (when `collapsible`), each condition in reading order, then Search and Reset. `Enter` in a one-line input searches, as in any form; in MultiValueInput it starts a new line. `Enter` or `Space` on a Button presses it.
- IME: `Enter` while a Korean (or any IME) composition is open in a one-line input commits the composition and does not search.
- Focus: stays where it is on Search and Reset; Reset does not move it. The toggle follows Collapsible (`aria-expanded`, `color.focus` ring).
- MultiValueInput's count line is its description (`aria-describedby`) and a polite live region, so a screen reader hears the new count after typing or pasting. Past `max` the input is `aria-invalid` and the line says the limit in words, not only in red.
- Built-in text: English by default. Pass `labels` with only the entries to change, for example `labels={{ title: "검색 조건", search: "검색", reset: "초기화" }}` on SearchPanel, and on MultiValueInput `` labels={{ hint: "쉼표, 띄어쓰기, 줄바꿈으로 나눠 입력해요", count: (n, d) => `${n}개 입력${d ? ` · 중복 ${d}개 제외` : ""}`, tooMany: (n, max) => `${n}개를 입력했어요. 한 번에 ${max}개까지 검색할 수 있어요` }} ``.
- With `name`, MultiValueInput submits one form entry per value, so `onSearch`'s FormData has `getAll(name)`.

## Spacing

- The following border and dividers apply only to the default outlined variant.
- The outlined panel uses `radius.lg` corners, a `color.line.default` border, `color.surface.default`, text `text.body-sm`.
- From `md`, the label column is at least 7rem and as wide as its longest label, on `color.surface.subtle`, with `spacing.sm` above and below and `spacing.md` on each side; the condition column has the same padding. Fields are separated by a `color.line.default` line.
- Below `md`, a field has `spacing.sm` above and below, `spacing.md` on each side, and `spacing.xs` between the label and the controls.
- Controls in a field sit `spacing.xs` apart.
- Search and Reset: `spacing.md` around them, `spacing.xs` between them, each at least 6rem wide.
- MultiValueInput's count line is `text.label-sm` in `color.fg.subtle`, `spacing.2xs` under the input.
- The collapsible header has `spacing.sm` above and below and `spacing.md` on each side; the conditions open under a `color.line.default` line.

```pottery-rules
{
  "SearchPanel": { "border-radius": "radius.lg" },
  "SearchField": { "padding": "spacing.md", "gap": "spacing.xs" }
}
```
