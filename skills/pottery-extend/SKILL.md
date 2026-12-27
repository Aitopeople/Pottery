---
name: pottery-extend
description: Use when adding a reusable product part or resolving a missing behavior, variant or token in Pottery.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Extend

> Make the smallest useful part and keep a path back to its consumers.

## Inputs

Desired behavior, consumer and existing `pottery` P1 results.

## Rules

- **E1** Reuse lookup results. Try another term only for ambiguous matches and test composition against the closest spec.
- **E2** Page layout, illustration and scoped styles stay local under `pottery` P3. They need no component record.
- **E3** Count actual consumers. A third similar use prompts comparison of behavior and ownership before consolidation.
- **E4** Preserve `pottery` P13 with accessible primitives. Test another caller before sharing a new role, keyboard model or focus contract.
- **E5** Local parts can proceed. Only unresolved `pottery-build` B6 decisions need options, recommendation and consent in [extend.md](references/extend-template.md).
- **E6** Keep local parts near their consumers and preserve copy provenance. Use dashboard cleanup to inspect actual imports and public entries. Add stories when sharing a part or testing behavior.
- **E7** Document shared recipe limits and migrate only in-scope callers.
- **E8** Start registry additions as experimental and run `pottery maturity <name>`. Leave promotion and design sign-off to people, propose changes for package-only systems.
- **E9** Follow `pottery-review` R2 for exceptions and date temporary ones with `until=`.
- **E10** Reproduce the smallest gap at its owner. For shared compatibility use [the ladder](references/ladder.md).

## Steps

1. Compare reuse, local composition and shared scope. Apply E5 where needed.
2. Implement the chosen scope, verify the actual import or export and review any uncertain usage per E6.

## Done when

The part has a reachable consumer or an explicit pending decision.

## Before you finish

| Look for | Fix |
| --- | --- |
| Last consumer removed | Flag for review, check indirect consumers before removal. |
