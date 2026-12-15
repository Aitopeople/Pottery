# Search Panel

The condition panel on top of a back-office list: each condition's label in a column beside its controls, with Search and Reset under them. `SearchField` is one condition; `MultiValueInput` takes many values at once, such as order numbers pasted from a spreadsheet, and says how many it read.

## Caller decisions

Define fields, applied query, reset values and the data request. Use MultiValueInput for bulk identifiers and TagsInput for individually removable free terms.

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
- `columns-2` — `columns={2}` places two fields per row when the inside of the panel is at least 64rem wide. A field with `wide` takes the whole row. Use it for many short conditions → `TwoColumns`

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

- Below an inner panel width of 48rem, each field puts its label above the controls. Controls in a field wrap onto more lines as they need.
- Below 48rem Search and Reset share the available width and stack when they cannot fit 6rem each. In wider panels they sit centered below the conditions.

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
- From 48rem of inner panel width, the label column follows the longest label between 7rem and 12rem. Longer labels wrap. It uses `color.surface.subtle`, with `spacing.sm` above and below and `spacing.md` on each side. The condition column has the same padding. Fields are separated by a `color.line.default` line.
- Below 48rem of panel width, a field has `spacing.sm` above and below, `spacing.md` on each side, and `spacing.xs` between the label and the controls.
- Controls in a field sit `spacing.xs` apart.
- Search and Reset use `spacing.md` around them and `spacing.xs` between them. Below 12rem of inner width the header, fields and actions use `spacing.xs` side padding. Below 8.5rem it shrinks to `spacing.2xs` to keep dates readable.
- MultiValueInput's count line is `text.label-sm` in `color.fg.subtle`, `spacing.2xs` under the input.
- The collapsible header has `spacing.sm` above and below and `spacing.md` on each side; the conditions open under a `color.line.default` line.

```pottery-rules
{
  "SearchPanel": { "border-radius": "radius.lg" },
  "SearchField": { "padding": "spacing.md", "gap": "spacing.xs" }
}
```
