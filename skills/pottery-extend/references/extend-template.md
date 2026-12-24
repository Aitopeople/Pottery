---
status: draft
task: <kebab-case-name>
gap: <part | variant | token>
need: <what the screen has to do, in one line>
decision:
created: <YYYY-MM-DD>
---

# Extend: <the need>

## Searched

| `pottery find` query | Closest hits |
| --- | --- |
| <words, by what the part does> | <names> |

## Near misses

| Component, variant or token | Why it does not fit (its spec's line, or the value's distance) |
| --- | --- |
| <name> | <…> |

## Count

- This screen: <n>
- Other screens in the code: <n, with files>
- The ledger (`.pottery/extensions.md`): <n, with names>

## New token or new behavior

- Token: <none, or the value and what it styles>
- Behavior: <none, or the role, keys or focus handling it needs>

## Who can change the design system

<Inside the design system / `system.source` (can add here) / `system.package` (proposal only)>

## Options

| Rung | What it takes | What happens next | Open to this gap |
| --- | --- | --- | --- |
| Use what exists | <the closest thing, and what is lost> | Build goes on | yes |
| Product token, for a token gap | <the new name and value in `@theme`> | | <yes / no, and why> |
| One-off | <the file, its story> | | <yes / no, and why> |
| Recipe | <the file, the one-offs it replaces> | | |
| Design-system component (or a proposal) | <what `pottery maturity` will ask for> | | |

## Compatibility

- Smallest failing use and alternate consumer
- Existing owner of behavior and decisions left to the caller
- Old call, reordered input, invalid case, added dependencies and measured size

## Recommendation

<One rung, and the reason. The user decides.>

## Decision

- Chosen: <use-existing | product-token | one-off | recipe | component | proposal>
- In the user's words: <…>
- Date: <YYYY-MM-DD>
- Exceptions: <none, or the rule, the reason, whose reason it is and the `until=` date if it is a stand-in>
