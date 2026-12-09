---
name: pottery-states
description: Use when a screen or component in a Pottery project works on its normal path and needs every other state designed and shown: empty, loading, errors, partial failure, one and many items, long text, big numbers, missing data, success. Gives each state a story with realistic worst-case data and checks them with pottery verify.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# States

> The normal path is one state of many: a screen is done when its worst day looks designed too.

Run it after `pottery-build`, on the screen it made, or on any existing screen. What each state says follows `pottery-copy`; what it must offer every user follows `pottery-a11y`.

## Inputs

- The screen or component, and where its data comes from.
- The brief's list of states at `.pottery/work/<task>/brief.md`, when there is one.
- Real limits when they are known: the longest name, the largest amount, the most items, the permissions that exist.

## Rules

- **ST1** Split what a page shows from how it gets its data: a view component takes the data (and loading and error) as props, and the page passes them in. A state that cannot be passed in cannot be shown, tested or reviewed.
- **ST2** Every state is its own story that renders alone: its data, props and decorators are in the story, not in whatever renders it.
- **ST3** Worst-case data looks real: a 40-character company name, a long Korean name with no spaces, 1,234,567,890원, 1,000 rows, an order with no phone number. Not "aaaa" or 999999.
- **ST4** An empty or error state says what happened and offers the next action: the first thing to create, how to widen a search, Retry, who can grant access.
- **ST5** A loading state keeps the layout: Skeleton in the size and shape of the content it stands for, so nothing jumps when the data arrives.
- **ST6** Every state is reachable by `pottery verify`, including those an action leads to: a validation error, a confirm step, pending, a failed action, a success toast. Verify renders a story's `args` and `render`; it does not click, type or run `play`. So reach these through the props the component takes anyway (a dialog's `open` or `defaultOpen`, its step, `pending`, `error`), and show a toast by adding it on mount with `timeout: 0`. Never add a prop that fakes behavior (`failRefunds`, `simulateError`): a failure arrives as an error, and any stand-in service lives in the story file.

## Steps

1. **List.** Start from the brief's states, then go through the checklist in [the template](references/states-template.md), including the states an action leads to. Drop the states that cannot happen here, and write why.
2. **Split.** If the page fetches inside its view, separate them (ST1). Keep the change to the seam: same markup, data as props.
3. **Data.** Write fixtures for each state (ST3), in every language the screen ships in, with numbers and dates through `@/lib/format`.
4. **Design each state.** Choose the component for it (Empty, Skeleton, Alert, Toast, Progress) with `pottery find`, and the words with `pottery-copy` (ST4, ST5).
5. **Stories.** One story export per state, named after it (`NoResults`, `ErrorRetry`, `LongText`), in the screen's stories file (ST2, ST6).
6. **Check.** Run `pottery check`, then `pottery verify` on the stories file. Fix errors; under `lang:pseudo` and `viewport:360 input:touch`, read the overflow and clipped findings.
7. **Look.** Open the screenshots of each state at the baseline, 360px and `lang:pseudo`.
8. **Record.** Copy the template to `.pottery/work/<task>/states.md` and fill in every row, with the verify result.

## Done when

- Every state in states.md has a story, or a reason it cannot happen.
- `pottery verify` on the stories has no errors, and the clipped warnings left are deliberate truncation with the full text within reach (`pottery-a11y` A13).
- The screenshots for each state were opened.

## Before you finish

| Look for | Fix |
| --- | --- |
| `fetch`, `useQuery` or a data import inside the component a story renders | Pass the data in as props (ST1) |
| A state shown only by changing code or mocking the network | A story with that state's props (ST2) |
| "Test", "aaaa", 999999, five rows of short names | Realistic worst cases (ST3) |
| `return null` or nothing rendered for an empty list or an error | An Empty or Alert with the next action (ST4) |
| A Spinner where content will appear, or no loading state | Skeleton in the content's shape (ST5) |
| A Dialog, AlertDialog, Sheet or step whose open state lives only in its own `useState`, with no story showing it open | Take `open` or `defaultOpen` and the step as props, and add the story (ST6) |
| A `play` function, or a state that appears only after a click | Reach it through `args` or `render` (ST6) |
| A prop that fakes a result: `fail*`, `simulate*`, `mock*` | An `error` or status prop; the stand-in goes in the story file (ST6) |
| A state in the brief with no story and no reason | Add the story or write why it cannot happen (step 1) |
