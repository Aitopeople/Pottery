---
status: draft
task: <kebab-case-name>
axis: <structure | density | emphasis | flow | mood>
question: <the one question this axis answers, in the brief's terms>
chosen:
created: <YYYY-MM-DD>
---

# Variants: <screen or component>

Brief: `.pottery/work/<task>/brief.md` (if there is one)

## Held the same

- The brief, `src/variants/<task>/fixtures.ts`, the existing frame (if any), the copy, the tokens (mood: all but each variant's draft theme, whose values go under "What differs").
- <Another axis that could have changed and did not, and why it was held>

## The variants

| | What differs | Wins when | Gives up | Story | Screenshots (baseline · 360px) |
| --- | --- | --- | --- | --- | --- |
| A | <one line> | <who, how often, on which device> | <what this one costs> | `<StoryExport>` | `.pottery/work/<task>/variants/<file>.png` · `<file>.png` |
| B | | | | | |
| C | | | | | |

## Check

`pottery verify src/variants/<task>`: <the summary line, copied from the run>

| Variant | Findings |
| --- | --- |
| A | <none, or each warning with its condition> |
| B | |
| C | |

Live: the dashboard's Components screen, under `Variants/<task>`.

## Recommendation

<A, B or C, and the reason in the brief's terms. The user decides.>

## Choice

- Chosen: <A, B or C; or the mix that was asked for>
- Reason, in the user's words: <…>
- Date: <YYYY-MM-DD>
- Round: <1 or 2>
