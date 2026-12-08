# Skill evals

The format check (`lintSkills`, run by `pnpm test`) proves a skill is well formed. It cannot prove the skill makes an agent's work better. These tasks do that, by running the same prompt with and without the skills and scoring both the same way.

They call a model, so they are run by hand, not in CI. Record each comparison in `results/` with the date, the model and the Pottery version; a change to a skill that does not move a score is not evidence that it helped.

## Run one task

1. Start from a clean checkout and build: `pnpm install && pnpm build`.
2. **Without skills.** Make a working copy of `examples/order-table` on a branch, with no `.claude/skills` folder. Give the agent the task's prompt in a new session. When it finishes, score it:

   ```bash
   node skills/evals/score.mjs examples/order-table --verify
   ```

3. **With skills.** Reset the copy, then `pnpm pottery skills add` in it (add `--hook` to test the SessionStart hook as well). Same prompt, new session, same scoring.
4. Fill in the task's "by hand" checks for both runs: they cover what a script cannot see, such as which questions the agent asked and whether it opened the screenshots.

## What the score reports

| Field | Meaning |
| --- | --- |
| `changed` | Files the agent changed or added (outside `.pottery/` and `.claude/`) |
| `drift` | Drift errors and warnings in those files only, by rule |
| `copy.oneLanguageSamples` | `sample()` calls missing English or Korean |
| `copy.bareJsxText` | Text written straight into JSX, which a second language cannot replace |
| `notes` | Task folders under `.pottery/work/` and their files (values.md, review.md) |
| `verify` | With `--verify`: `pottery verify --changed` errors, warnings and what it could not check |

Lower is better for every count. `bareJsxText` is a heuristic: read the matches before counting a run as worse.

## Tasks

| Task | Skills it exercises |
| --- | --- |
| [01 · Refund dialog](tasks/01-refund-dialog.md) | pottery, pottery-build, pottery-a11y |
| [02 · Summary card from a spec](tasks/02-summary-card-from-spec.md) | pottery-build (values and questions), pottery-motion |
| [03 · Customer sheet, then review](tasks/03-customer-sheet.md) | pottery-build, pottery-review in a fresh session |
| [04 · Brief from a vague request](tasks/04-brief-from-a-vague-request.md) | pottery-shape |
| [05 · Order table states](tasks/05-order-table-states.md) | pottery-states, pottery-copy, verify with lang:pseudo |
| [06 · Error and empty-state copy](tasks/06-error-and-empty-copy.md) | pottery-copy, the Drift copy rules, @/lib/format |

`skills/evals` is not shipped: the CLI build copies every other folder under `skills/`.
