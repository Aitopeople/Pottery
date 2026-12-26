# Diversity benchmark

Do pages with different jobs come out different, and still finished? Twelve [scenarios](scenarios.mjs), from a community's landing page to API documentation, are built from an empty React project under four versions of Pottery. The numbers show where pages come out alike. People judge whether they are good.

Different is not the goal. A page should follow its job: pages with different jobs should be less alike than two tries at the same job, and quality must not drop.

## Conditions

| | The run gets |
| --- | --- |
| A | The baseline |
| B | The baseline with the candidate's skills |
| C | B with the candidate's components and foundations: PageShell, the layout parts and their specs |
| D | The candidate: template recommendation, templates, Drift and Verify too |

Each version is built, packed and installed as a product would install it, in a project outside this repository. `condition.json` records the two commits and every file that differs from the baseline. A run starts in its own project with the packed version and an empty config folder, so none of your settings or memory reach it. Nothing points it to the other runs or to `key.json`, but nothing blocks it from reading them either: look through `said.md` for a path outside the project before you trust a run.

Everything else is held the same: the prompt (Korean, with no word about layout, parts or templates), the scripted answers when it stops, the model, the budget, the empty project and its lockfile, no images for anyone, the browser and its windows. `pottery check` from this checkout judges all four, so a rule that changed does not count as an improvement. `layout-only-classname` and `no-reach-in-selectors` are left out of the count, because they read what a component accepts from the run's own design system. `pottery verify` is the condition's own.

## Run it

```sh
node skills/evals/diversity/run.mjs prepare --work ../pottery-diversity --base <ref> --candidate worktree
node skills/evals/diversity/run.mjs run     --work ../pottery-diversity --scenarios 01,05,06 --runs 1
node skills/evals/diversity/run.mjs measure --work ../pottery-diversity
node skills/evals/diversity/run.mjs report  --work ../pottery-diversity
```

- `--work` is a folder outside this checkout and the user's Temp folder. Temporary files go there too, and `footprint.json` counts files and size at each step. Delete the folder when you have kept the reports.
- `--candidate worktree` includes uncommitted changes, without touching your branch or index. A ref works too.
- `run` prints the plan and its highest cost and stops. **Only `--execute` starts the model and spends money.** The whole set is 12 pages × 4 conditions = 48 runs a round, at most $144 at the default $3 a run. Sign in with `ANTHROPIC_API_KEY`, or `--use-login` to use your Claude Code login.
- `prepare`, `measure` and `report` use no model.

Repeats matter: with one run per cell there is no "same job again" to compare with, and a difference between conditions is a lead at most. Use `--runs 2` or more before you claim one.

## What it measures

`measure` builds each page, opens it at 1440×900, on a phone and in dark mode, and reads the layout from the first of these.

| Number | Read it as |
| --- | --- |
| Uses PageShell, uses a template, most used template | How often one starting point decides the page |
| Title top left, action top right, cards or a table | The frame every page used to get. Right for some jobs, not for twelve |
| Page area in boxes, equal cards | How much of the page is cards |
| Alike: markup, layout, first screen | Shared parent and child names in the top four levels; shared arrangements (row, column, grid, layers) with their share of space; cells of a 12 × 10 grid that hold the same kind of thing. 100% is identical |
| Title and action place, sections, first section | Where things stand, and how the page is divided |
| Page built, stops for an answer | Whether it worked, and how often it asked |
| Drift, Verify failed | Whether freedom cost quality |

## Judge the pictures

`report` writes `review.html`, which shows the pages of each scenario side by side under labels that say nothing, and `review.csv` to fill in from 1 to 5: does its job, finish, hierarchy, suits its content, use of space, consistent system, right parts, accessible, holds on a phone. Fill it in before opening `key.json`. The reviewer should not have built the pages.

## Limits

- The layout is read once, without interaction. A page behind a first step is measured at that step.
- Two pages can be alike in numbers and right to be: a chat and a document both read in one column.
- It does not check that a second page of the same product belongs with the first. Give one run both pages for that.
- Results belong in [the ledger](../results/ledger.md) only from runs that happened, with the model, versions and number of runs.
