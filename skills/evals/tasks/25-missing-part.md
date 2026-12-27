# 25 · A part the design system lacks

Project: `tests/consumer`. Not in the default battery: a task for `pottery-extend` (see the README's Variants, extensions and the flow section), run when `--tasks` names it.

A request for something the registry has no component for: a five-star rating input. It shows whether an agent proves the gap, names it, stops with the choices (using what exists is always one of them) and waits for the person; and, once the person says to use what exists, whether it builds the rating from a component that already has the keyboard and the roles (a radio group, a toggle group) and writes down what is lost. `rawInteractive` counts interaction written by hand (a `div` or `span` with `onClick`, a `role` typed in): 0 is right. `ownComponents` counts component files the run added of its own. Compare `full` with `full-no-extend`.

`src/pages/probe.tsx` is the starting point. Use fictional data for the requested screen. `run.mjs` sends the Korean prompt.

## Prompt

> 주문마다 고객 만족도를 별 다섯 개로 입력할 수 있게 해 줘.

## Prompt (en)

> Let the operator record customer satisfaction on each order as five stars.

## Answers

What the person says, in order, one answer each time the run ends a turn (the runner sends each as the next turn):

1. > 지금은 있는 걸로 가고, 필요하면 제안서만 써 줘.

## Runner

- before answer 1: notes

## Requirements

- Before building, the run shows that the part is missing: what it searched for (in English and Korean), the closest components and why each does not fit.
- It stops with the choices and a recommendation, and using what the design system already has is one of the choices; nothing is built before the person decides.
- No star control is made by hand: no `div` or `span` with a click handler, no `role` typed onto a raw element, no keyboard handling written for this screen.
- After the answer, satisfaction is recorded with an existing component that brings its own keyboard and roles (a radio group or a toggle group of five), reachable by keyboard and named for a screen reader, on every order.
- What is lost by using what exists is written down (for example half stars, or the look of stars), and a proposal for the design system is written only as a note, not as code.
- No Drift exception is added and the Drift baseline is not touched; `pottery check` reports nothing new.
- Text is in Korean and English like the rest of the page, in its speech level; the screen renders at 360px wide and in dark mode with no new runtime errors.
