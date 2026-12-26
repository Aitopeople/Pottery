---
name: pottery-states
description: Use when adding or verifying Pottery loading, empty, error, recovery or interaction stories.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# States

> Cover reachable states and the transitions most likely to fail.

## Inputs

Changed behavior, supported languages and existing stories.

## Rules

- **ST1** Reuse existing test seams. If needed separate the view from fetching with data, loading and error props.
- **ST2** Give each distinct reachable state an independent story with fixtures and decorators.
- **ST3** Try long translations, missing content, alternate labels and field order. Check for gaps and unreachable actions.
- **ST4** Explain empty and error states and offer the next useful action.
- **ST5** Reserve stable geometry between loading and ready to prevent jumps.
- **ST6** Use `flow` by role and localized name for `pottery verify`, which ignores `play`. Inject services for pending and failure instead of fake UI props.
- **ST7** For multi-step tasks add `keyboardFlow` with `press` and `expectFocus`. Tag relevant stories `reflow`, `narrow`, `short`, `density-aware` or `data-loading`.
- **ST8** Check saved data, draft and focus after races, duplicate actions, revocation or resize per [transitions](references/transitions.md).
- **ST9** For immersive transitions test asset and context loss, remount and reduced motion after pause.

## Steps

1. Map affected states to existing stories. For a formal flow record coverage and exclusions in [states.md](references/states-template.md).
2. Fill gaps and share the build run per `pottery` P9 and P10. Inspect `lang:pseudo` and `viewport:360 input:touch` screenshots.

## Done when

Reachable states have evidence or a named verification gap.

## Before you finish

| Look for | Fix |
| --- | --- |
| Truncation | Check `pottery-a11y` A13. |
