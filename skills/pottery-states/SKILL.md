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

- After a resize or a query change, check tab selection, current page and the empty result. Restore focus when clearing search.

- **ST1** Split what a page shows from how it gets its data: a view component takes the data (and loading and error) as props, and the page passes them in. A state that cannot be passed in cannot be shown, tested or reviewed.
- **ST2** Every state is its own story that renders alone: its data, props and decorators are in the story, not in whatever renders it.
- **ST3** Exercise realistic limits in the caller’s data, including long translations and missing optional content. For a shared component, vary the labels, order or actions in a standalone story. Verify that omitted parts leave no empty space or unreachable controls.
- **ST4** An empty or error state says what happened and offers the next action: the first thing to create, how to widen a search, Retry, who can grant access.
- **ST5** Render loading and ready with the same containing width, wrappers, gutters, header, controls and column rules. Compare their first content origin and next section at the same viewport. Reserve known lines using the same typography. Separate movement caused by unknown content from a preventable shell change. Two screenshots cannot measure layout shift over time.
- **ST6** Every state is reachable by `pottery verify`, including those an action leads to: a validation error, a confirm step, pending, a failed action, a success toast. Reach such a state the way a person does, with a `flow` on its story: the clicks, typing and key presses that lead there, each target found by role and name or by label, names written with `sample()` (`flow: () => [{ click: { role: "button", name: sample({ en: "Refund", ko: "환불" }) } }]`). Verify plays the flow with real input in every condition and checks where it leads; it does not run `play`. For a target folded in a compact layout, name its disclosure in `click.reveal` with `{ role, name }`. Require the same end state at both widths. Pending and failure come from a stand-in service the story passes in (through `args` or a decorator) that never answers or fails. Never add a prop that fakes behavior (`failRefunds`, `simulateError`) to the screen.
- **ST7** Match workflow stories to the task, success and recovery criteria. For multi-step interactions, add a `keyboardFlow` where supported. Test both Enter in a field and the submit button. Check the resulting value, checked or pressed state and visible focus after failure, retry and cancel. Use the same data alone and in context. Check Korean 360px touch with double text and compact desktop. Record untested combinations. Tag representative tight states with `reflow`, `narrow`, `short` or `density-aware` and delayed fetches with `data-loading`. Verify the failed interaction first and keep a valid control. A story called Keyboard needs real `press` steps and explicit `expectFocus` checks. Assert the resulting state after activation. Distinguish a pending write, a completed install and an interrupted restore. Test editing a file between preview and confirmation.
- **ST8** Test the transition as well as its endpoints. Reorder two responses, repeat a command during pending, then revoke permission or change the active ID. Assert which request commits, preserved drafts and selection, retry count and focus. Keep the state that exposed a bug as a repeatable story or test.
- **ST9** For an immersive story reject the asset, change its source, lose and restore the context, then remount. During playback change reduced motion both ways after pausing. Check poster, DOM copy, focus, and the user's pause at each boundary. Pair a filter with a fixed source, its zero setting and a restored setting. Give scroll examples real travel. Include changes above the scene and both slow strokes and large jumps for a pointer trail.

- For tables compare 0, 1 and 3 rows, loading, failure, retry and a short last page. Check long strings, dates and controls. Reserve rows only for paginated views. Check adjacent cards for unwanted stretch.

## Steps

1. **List.** Start from the brief's states, then go through the checklist in [the template](references/states-template.md), including the states an action leads to. Drop the states that cannot happen here, and write why.
2. **Split.** If the page fetches inside its view, separate them (ST1). Keep the change to the seam: same markup, data as props.
3. **Data.** Write fixtures for each state (ST3), in every language the screen ships in, with numbers and dates through `@/lib/format`.
4. **Design each state.** Choose the component for it (Empty, Skeleton, Alert, Toast, Progress) under `pottery` P1–P2, and the words with `pottery-copy` (ST4, ST5).
5. **Stories.** One story export per state, named after it (`NoResults`, `ErrorRetry`, `LongText`), in the screen's stories file (ST2, ST6).
6. **Check.** Share the build pass under P9–P10. If coverage is missing, run `pottery check` and `pottery verify` on the affected stories and page. Fix errors. Read overflow and clipping findings under `lang:pseudo` and `viewport:360 input:touch`.
7. **Look.** In `pottery-flow` assign all state screenshots to the independent reviewer in step 5. Otherwise open any screenshots not yet inspected for each state in this task at the baseline, 360px and `lang:pseudo`.
8. **Record.** Copy the template to `.pottery/work/<task>/states.md` and fill in every row, with the verify result. In an active `pottery-flow`, hand the completed states back to the independent review stage in the same turn.

## Done when

- Every state in states.md has a story, or a reason it cannot happen.
- `pottery verify` on the stories has no errors, and the clipped warnings left are deliberate truncation with the full text within reach (`pottery-a11y` A13).
- The screenshots for each state were opened or assigned under step 7.

## Before you finish

| Look for | Fix |
| --- | --- |
| `fetch`, `useQuery` or a data import inside the component a story renders | Pass the data in as props (ST1) |
| A state shown only by changing code or mocking the network | A story with that state's props (ST2) |
| "Test", "aaaa", 999999, five rows of short names | Realistic worst cases (ST3) |
| `return null` or nothing rendered for an empty list or an error | An Empty or Alert with the next action (ST4) |
| A Spinner where content will appear, or no loading state | Skeleton in the content's shape (ST5) |
| A dialog, confirm step, pending or failed state that appears only after a click, with no story that shows it | A story whose `flow` leads there (ST6) |
| A `play` function | The same steps as a `flow`; verify does not run `play` (ST6) |
| A prop that fakes a result: `fail*`, `simulate*`, `mock*` | A stand-in service passed in by the story (ST6) |
| A state in the brief with no story and no reason | Add the story or write why it cannot happen (step 1) |
| Every static story passed but a retry changed a different item | Replay the transition with stable IDs and a late result, then check the exact record and feedback (ST8) |
