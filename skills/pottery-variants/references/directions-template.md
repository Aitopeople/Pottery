---
status: draft
task: <kebab-case-name>
axis: directions
question: Which one looks like this product?
chosen:
created: <YYYY-MM-DD>
---

# Directions: <page>

Brief: `.pottery/work/<task>/brief.md` (if there is one)

## Held the same

- Facts and actions: `src/variants/<task>/fixtures.ts`
- What the copy claims: <one line>

## The directions

| | A · <lead> | B · <lead> | C · <lead> |
| --- | --- | --- | --- |
| Purpose: who comes, to do or feel what | | | |
| Fact only this one can say | | | |
| Lead | | | |
| Layout: what stands where on the first screen | | | |
| Character: title font, palette, images, motion | | | |
| Sections in order | | | |
| Opens and ends with | | | |
| Wins when | | | |
| Gives up | | | |
| Story · page theme | `<Story>` · `<task>-<lead>` | | |
| Screenshots (baseline · 360px) | | | |

No two share a first-screen composition or a section order: <checked before code · checked in the screenshots>

## Check

`pottery verify src/variants/<task>`: <the summary line, copied from the run>

| Direction | Findings |
| --- | --- |
| A | <none, or each warning with its condition> |
| B | |
| C | |

Live: the dashboard's Components screen, under `Variants/<task>`.

## Recommendation

<A, B or C, and why it looks like this product. The user decides.>

## Choice

- Chosen: <A, B or C; or the mix that was asked for>
- Reason, in the user's words: <…>
- Date: <YYYY-MM-DD>
- Round: <1 or 2>
