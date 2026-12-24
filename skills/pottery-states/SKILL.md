---
name: pottery-states
description: Use when a screen or component in a Pottery project works on its normal path and needs every other state designed and shown: empty, loading, errors, partial failure, one and many items, long text, big numbers, missing data, success. Gives each state a story with realistic worst-case data and checks them with pottery verify.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# States

> The normal path is one state of many: a screen is done when its worst day looks designed too.

## Inputs

- The screen or component, and where its data comes from.
- The brief's list of states, when there is one.
- Real limits when known: the longest name, the largest amount, the most items, the permissions that exist.

## Rules

- **ST1** Split what a page shows from how it gets its data: a view takes the data, loading and error as props, and the page passes them in.
- **ST2** Every state is its own story that renders alone, with its data, props and decorators in the story.
- **ST3** Use realistic limits: long translations, missing optional content, other labels and order for a shared component. Omitted parts leave no empty space or unreachable control.
- **ST4** An empty or error state says what happened and offers the next action: the first thing to create, how to widen a search, Retry, who can grant access.
- **ST5** Loading and ready share width, header, controls and columns, so nothing jumps when data arrives. Reserve lines you know; Skeleton takes the shape of the content.
- **ST6** Every state is reachable by `pottery verify`, the ones an action leads to included: write a `flow` on the story, with targets found by role and name (`sample()` for the names). Pending and failure come from a stand-in service the story passes in. Never add a prop that fakes behavior (`simulateError`), and no `play` function; verify does not run it.
- **ST7** Match stories to the task, success and recovery in the brief, and give multi-step interactions a `keyboardFlow` with real `press` steps and `expectFocus`. Tag tight states `reflow`, `narrow`, `short` or `density-aware`, and delayed fetches `data-loading`.
- **ST8** Test the transition as well as its ends: two answers out of order, a command repeated while pending, a permission revoked, a resize. Check what was saved, the draft and focus ([transitions](references/transitions.md)).
- **ST9** An immersive story also loses its asset and its context, remounts, and changes reduced motion after a pause ([transitions](references/transitions.md)).

## Steps

1. **List.** Start from the brief's states, then go through [the template](references/states-template.md). Drop what cannot happen here, and write why.
2. **Split.** Separate fetching from the view if they are mixed (ST1), and change nothing else.
3. **Design.** For each state choose what the person sees and can do with the words from `pottery-copy` and fixtures in every shipped language (ST3, ST4).
4. **Stories.** One export per state, named after it (`NoResults`, `ErrorRetry`), in the screen's stories file.
5. **Check.** Share the build's run (`pottery` P9, P10), and read overflow and clipping findings under `lang:pseudo` and `viewport:360 input:touch`.
6. **Look and record.** Open each state's screenshots, or assign them to the reviewer in `pottery-flow`. Fill in every row of `.pottery/work/<task>/states.md`.

## Done when

- Every state in states.md has a story, or a reason it cannot happen.
- `pottery verify` has no errors on the stories, and text cut short is within reach (`pottery-a11y` A13).

## Before you finish

| Look for | Fix |
| --- | --- |
| `fetch`, `useQuery` or a data import inside the component a story renders | Pass the data in as props (ST1) |
| `return null` for an empty list or an error | Say what happened and offer the next action (ST4) |
| A dialog, confirm step, pending or failed state with no story | A story whose `flow` leads there (ST6) |
| Every static story passes but a retry changed another item | Replay it with stable IDs and a late answer (ST8) |
