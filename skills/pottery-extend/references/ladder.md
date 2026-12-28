# The ladder

Choose the scope that fits directly. Missing search results do not limit the requested design. A local part can remain local even when shared adoption is declined.

| Capability mode | Decide locally |
| --- | --- |
| built-in | Use the component’s own behavior and check its defaults. |
| composable | Combine compatible primitives or HTML. Verify keyboard and focus across the boundaries. |
| extensible | Use slots, styles and events. Check the extremes of any image behind text. |
| caller-owned | Own data, policy and interactions. Build a local part or hook, or use a suitable external library. |

For registry work place these relationships under `meta.contract` in `registry-item.json`. Name the exports, verify conditions, actions and expectations, and reference tests or runnable previews. A preview may also be a composition example. Examples can be empty. Keep results outside the contract.

| Rung | What it is | Choose it when |
| --- | --- | --- |
| 0 Use what exists | The closest component, component variant or token, with what is lost written down | The loss does not touch the brief's "Done means". Offer only when it fits |
| 1 One-off | A part next to one screen, using local code, native elements, registry parts or an external library | One screen, with behavior composed from accessible primitives |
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
| 1 | Local part beside the screen | Dashboard consumers (E6) |
| 2 | Shared recipe and behavior examples | Check callers |
| 3 | Shared component, stories, bilingual specs, registry and behavior tests | `pottery maturity` result |
| 3, read-only system | Shared proposal | Open decisions |

The gates a component must meet are whatever `pottery maturity <name>` reports for it. Read them from the command, not from memory.

## Doing each rung

- **Use what exists.** Pick the candidate that preserves the person's action. Compare whether the choices stay visible, how many actions it takes and what the keyboard does. For a short scale with one visible choice, look at radio and single-select toggle groups.
- **Product token.** Declare a new name in the `@theme` of the stylesheet `styles.global` names, after the Pottery import, and use its utility.
- **One-off.** Compose locally or copy the closest component with `pottery add button --as status-button`. The copy is the product's own: not in `pottery.lock`, never touched by `pottery add`. Move the file and its story next to the screen, keep their provenance comments and fix the story's import. Include the story in the P9 run.
- **Recipe.** Write the file and stories the table names. A motion or interaction piece follows the design system's recipe contract and `pottery-motion`.
- **Design-system component.** An English spec, verification cases for supported behavior, optional examples and a registry item with `meta.contract` (experimental, an owner the user names), a keyboard test when interactive, new tokens through `pottery tokens build`. Then `pottery registry build`, `pottery maturity <name>` until its machine gates pass, and `pottery add <name>` in the product.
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
