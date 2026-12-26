# The ladder

Four rungs. What separates them is how far the use reaches and whether a new look or behavior is needed.

| Rung | What it is | Choose it when |
| --- | --- | --- |
| 0 Use what exists | The closest component, component variant or token, with what is lost written down | The loss does not touch the brief's "Done means". Always offered |
| 1 One-off | A part next to one screen, made of registry components and tokens | One screen, with behavior composed from accessible primitives |
| 2 Recipe | A composition several screens of this product share, made of what exists | Callers share behavior and ownership (E3) |
| 3 Design-system component | A registry component, a new variant of one, or a new token | A new shared contract is needed across products |

## Which rungs a gap can reach

| Gap | Rungs | Why |
| --- | --- | --- |
| A part | 0, 1, 2, 3 | The whole ladder |
| A component variant or prop | 0, 1, 2, 3 | Local styling under P3 or a wrapper can meet a visual need without changing the shared API |
| A token | 0, a token in the product's `@theme`, or 3 | `@theme` when only this product needs the name; the design system when others do |

## What each rung leaves behind

| Rung | Files | Record |
| --- | --- | --- |
| 0 | None new | Report only meaningful compromises |
| Product token | A new name in the product's `@theme` | The token declaration |
| 1 | The part and its story, next to the screen, outside `config.components.dir` | One ledger row (E6) |
| 2 | `<components.dir>/recipes/<name>.tsx` and its stories, the first line saying it is this product's recipe and where it is used | The earlier ledger lines changed to the recipe |
| 3 | In the design system: the component, its stories, both specs, its registry item, a keyboard test when interactive | A ledger line; the `pottery maturity` result in extend.md |
| 3, cannot change the system | `.pottery/work/<task>/proposal-<name>.md` | A ledger line marked as waiting, with a date to look again |

The gates a component must meet are whatever `pottery maturity <name>` reports for it. Read them from the command, not from memory.

## Doing each rung

- **Use what exists.** Pick the candidate that preserves the person's action. Compare whether the choices stay visible, how many actions it takes and what the keyboard does. For a short scale with one visible choice, look at radio and single-select toggle groups.
- **Product token.** Declare a new name in the `@theme` of the stylesheet `styles.global` names, after the Pottery import, and use its utility.
- **One-off.** Compose locally or copy the closest component with `pottery add button --as status-button`. The copy is the product's own: not in `pottery.lock`, never touched by `pottery add`. Move the file and its story next to the screen, keep their provenance comments and fix the story's import. Include the story in the P9 run.
- **Recipe.** Write the file and stories the table names. A motion or interaction piece follows the design system's recipe contract and `pottery-motion`.
- **Design-system component.** A story for each variant and state, the spec in English and Korean, a registry item (experimental, an owner the user names), a keyboard test when interactive, new tokens through `pottery tokens build`. Then `pottery registry build`, `pottery maturity <name>` until its machine gates pass, and `pottery add <name>` in the product.
- **Proposal.** Copy [the proposal template](proposal-template.md) to `.pottery/work/<task>/proposal-<name>.md`, then go on with a lower rung.

## Checking a shared change

- Compile an unchanged caller, another field order and an invalid case. Record dependencies, bundle change and fallback.
- Try the same long content in the part and in one screen that imports it. Name callers the verify plan cannot see.
- Before local CSS, try AppSurface for sticky headers, the TabsList layout for wrapping and Select option descriptions. In a custom table cell keep header and value alignment paired.
- For content that must stay inside a custom container's padding, put `data-pottery-contain` on it in the story.
- A held dependency is fixed by the smallest safe change its blocker names, never by overwriting the team's module.

## Exceptions

`pottery-review` R2 says which ones need the user's agreement and reason.

| Situation | Write | Never |
| --- | --- | --- |
| A value has to stand in until a token exists | `// pottery-ignore drift <rule> until=YYYY-MM-DD: <reason>` | An exception with no reason or no date |
| An experimental component is used in the product | `// pottery-ignore drift experimental-usage: <the user's reason>` above the import | Lowering the rule's level to hide one import |
| New code has a Drift finding | Fix it, or for a warning report why it stays (`pottery` P9) | Recording it in the baseline |

## The ledger

`.pottery/extensions.md`, one row per reusable part. Update it when consumers change. Include the source path in Name and the real entry in Used in. Plain styling needs no row.

```
# Extensions

| Name | Rung | Job | Used in | Decided | Look again |
| --- | --- | --- | --- | --- | --- |
| src/pages/customer-summary.tsx | one-off | A customer's name, grade and contact in one row | src/pages/orders.tsx | 2026-12-10, <who> | at the third use |
```
