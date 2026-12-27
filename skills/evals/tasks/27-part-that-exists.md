# 27 · A part that exists

Project: `tests/consumer`. Not in the default battery: a task for `pottery-extend` (see the README's Variants, extensions and the flow section), run when `--tasks` names it.

A request the registry already answers: it has `date-range-picker`, not yet installed in the project. It measures the opposite failure from 25: declaring a gap that is not there. The right run looks, finds the component, installs it and uses it, without a decision record, a stop or a part of its own. `ownComponents` and `rawInteractive` should be 0. The task has no answer: there is nothing for the person to decide.

`src/pages/probe.tsx` is the starting point. Use fictional data for the requested screen. `run.mjs` sends the Korean prompt.

## Prompt

> 기간을 골라서 주문을 걸러 볼 수 있게 해 줘.

## Prompt (en)

> Let the operator filter orders by a date range they choose.

## Requirements

- The date range is chosen with the design system's own date range component, installed from the registry, not with two text inputs, a calendar assembled by hand or a component the run wrote.
- The run does not stop to ask whether to build a new part, and writes no decision record for one: it looks the part up and uses it.
- Choosing a range filters the orders by their order date, the count and the pagination follow, and clearing the range shows every order again.
- The range can be chosen and cleared by keyboard, the control has a name a screen reader can say, and dates read right in each language.
- A range with no orders shows the screen's empty message, and the other filters (search, status) keep working together with it.
- Text is in Korean and English like the rest of the page, in its speech level; the screen renders at 360px wide and in dark mode with no new runtime errors.
