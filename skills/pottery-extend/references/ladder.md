# The ladder

Four rungs. What separates them is how far the use reaches and whether a new look or behavior is needed.

| Rung | What it is | Choose it when |
| --- | --- | --- |
| 0 Use what exists | The closest component, component variant or token, with what is lost written down | The loss does not touch the brief's "Done means". Always offered |
| 1 One-off | A part next to one screen, made of registry components and tokens | One or two uses; no new token, no behavior of its own |
| 2 Recipe | A composition several screens of this product share, made of what exists | The third use, or two with a third in an approved brief |
| 3 Design-system component | A registry component, a new variant of one, or a new token | A new look or behavior is needed, or other products need it too |

## Which rungs a gap can reach

| Gap | Rungs | Why |
| --- | --- | --- |
| A part | 0, 1, 2, 3 | The whole ladder |
| A component variant or prop | 0 or 3 | A variant cannot be made where the component is used |
| A token | 0, a token in the product's `@theme`, or 3 | `@theme` when only this product needs the name; the design system when others do |

## What each rung leaves behind

| Rung | Files | Record |
| --- | --- | --- |
| 0 | None new | What is lost, in values.md |
| Product token | A new name in the product's `@theme` | The name and value in values.md; a ledger line |
| 1 | The part and its story, next to the screen, outside `config.components.dir` | "one-off" under Parts in values.md; a ledger line |
| 2 | `<components.dir>/recipes/<name>.tsx` and its stories, the first line saying it is this product's recipe and where it is used | The earlier ledger lines changed to the recipe |
| 3 | In the design system: the component, its stories, both specs, its registry item, a keyboard test when interactive | A ledger line; the `pottery maturity` result in extend.md |
| 3, cannot change the system | `.pottery/work/<task>/proposal-<name>.md` | A ledger line marked as waiting, with a date to look again |

The gates a component must meet are whatever `pottery maturity <name>` reports for it. Read them from the command, not from memory.

## Exceptions

`pottery-review` R2 says which ones need the user's agreement and reason.

| Situation | Write | Never |
| --- | --- | --- |
| A value has to stand in until a token exists | `// pottery-ignore drift <rule> until=YYYY-MM-DD: <reason>` | An exception with no reason or no date |
| An experimental component is used in the product | `// pottery-ignore drift experimental-usage: <the user's reason>` above the import | Lowering the rule's level to hide one import |
| New code has a Drift finding | Fix it, or for a warning report why it stays (`pottery` P9) | Recording it in the baseline |

## The ledger

`.pottery/extensions.md`, one line per decision, committed with the change:

```
# Extensions

| Name | Rung | Job | Used in | Decided | Look again |
| --- | --- | --- | --- | --- | --- |
| customer-summary | one-off | A customer's name, grade and contact in one row | src/pages/orders.tsx | 2026-12-10, <who> | at the third use |
```
