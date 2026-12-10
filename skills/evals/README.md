# Skill evals

The format check (`lintSkills`, run by `pnpm test`) proves a skill is well formed. It cannot prove the skill makes an agent's work better. These evals do that: the same prompt, run several times under each configuration, scored the same way.

The method follows Astryx's vibe tests ([the post](https://github.com/meta/astryx/blob/main/apps/docsite/src/content/blog/posts/vibe-tests.md) and the [Vibe Tests wiki](https://github.com/meta/astryx/wiki/Vibe-Tests)):

- **Naive prompts.** A prompt describes what a person needs, not how to build it. It names no components and says nothing about Pottery or its skills.
- **Isolated runs.** Each run starts from HEAD in its own git worktree. It runs in headless Claude Code with an empty config folder (`CLAUDE_CONFIG_DIR`), so no one's memory, CLAUDE.md, plugins or skills leak in. The configuration's skills are the only difference.
- **A separate judge.** One judge per task reads every run's diff, screenshots and metrics under blind labels, and scores them against the task's requirements and the rubric in [judge.md](judge.md). Runs never grade themselves.
- **Repeats, and modest claims.** Agents are not deterministic. A configuration is better only where the difference is larger than the spread between its own runs.

## Configurations

| Name | The agent gets |
| --- | --- |
| `none` | The Pottery project (design system, CLI), no skills |
| `thin` | [One short `pottery` skill](configs/thin/pottery/SKILL.md) in the style of Astryx's: use `pottery info` and `find`, keep `className` to placement, finish with `check` and `verify`. Not shipped |
| `full` | The skills Pottery ships (`packages/cli/skills`, as built from HEAD) |
| `full-no-templates` | `full`, with the page templates taken out of the worktree: their folders under `design-system/templates/`, and their entries and item files in the built registry, so `pottery build`, `find`, `info` and `add` see none and there is no source to copy. `PageShell` and `Stat` stay, since they are components. Runs only when `--configs` names it ([Templates](#templates)) |

## Run

You need:

- A way to sign in, since an empty config folder has no login: `ANTHROPIC_API_KEY` in the environment, or `--use-login`, which copies your Claude Code login file (`~/.claude/.credentials.json`, and nothing else) into each run's config folder for the run's length and deletes it after. With `--use-login`, usage counts against your plan and a refreshed token is written back to your login. A run refreshes the token only once it has expired, and two refreshes at once could revoke it, so runs go in parallel (`--concurrency`, at most 4) only while the token stays valid for the battery's planned length: the runner refreshes it once with a tiny request first if needed, and falls back to one at a time when the token would not last. macOS keeps the login in the Keychain, so use the key there
- Chromium for Playwright (`pnpm exec playwright install chromium`)
- `claude` on the PATH
- a committed tree, since runs start from HEAD

### Tiers

An agent run takes 3 to 5 minutes, so run only as much as the question needs. The times below are for one agent at a time; `--concurrency 3` divides the agent time by about three when the login allows it.

| Tier | Runs | Time | Use it for | What it can show |
| --- | --- | --- | --- | --- |
| `targeted` | the task and configuration a change touches, once (`--tasks` and `--configs` required) | about 5 minutes a run | one skill rule changed: did the agent now do what the rule asks? | whether the behavior appears, not whether it is better on average |
| `screen` (default) | 3 tasks × 3 configurations × 1 = 9 | about 35 minutes | several skills changed: a large regression, or a lead worth a confirm run | leads only: one run per cell has no spread |
| `confirm` | 3 × 3 × 3 = 27 | about 1 hour 50 minutes | a release, or before claiming one configuration does better | a difference larger than the spread |

```bash
node skills/evals/run.mjs --tier targeted --tasks 01 --configs full --use-login
node skills/evals/run.mjs --tier screen --use-login
node skills/evals/run.mjs --tier confirm --use-login
```

`screen` and `confirm` run `none`, `thin` and `full` unless `--configs` names others. `--runs` overrides the tier's run count. `--dry-run` prepares the worktrees and prints the agent command without calling a model. `--keep` leaves the worktrees for inspection. `--no-judge` skips judging. `--model` defaults to `opus`. While an agent works, the next run is prepared and the last one scored; `--serial` turns that off.

Each run:

1. Prepares a worktree: install, build, the design system's tokens, and the configuration's skills (for `full-no-templates`, also the templates taken out, and the names logged), committed as the starting point.
2. Records Drift as it is at the start.
3. Sends the task's Korean prompt to `claude -p` with the same tools for every configuration. It may edit files and run the project's own commands (pnpm, node, pottery); the web is off. `--max-budget-usd` caps each run.
4. Scores the result with [score.mjs](score.mjs) (`--before`, `--verify`, `--typecheck`).
5. Keeps the diff, the agent's final message (with skill names redacted) and screenshots under `results/<time>/<label>/`.

The labels (`run-xxxx`) are random. The key that maps them to configurations is written only after the judges finish.

### Templates

Page templates ([the contract](../../design-system/templates/README.md)) should help an agent where one fits and never pull a page into the wrong shape where none does. Compare `full` with `full-no-templates`: the same skills, with and without templates to start from.

Two tasks make the pair: [07](tasks/07-ops-dashboard.md), a page of headline numbers a dashboard template fits, and [08](tasks/08-payment-failure-causes.md), one measure looked at in depth, which no template fits on purpose.

```bash
node skills/evals/run.mjs --tier targeted --tasks 08 --configs full --use-login
node skills/evals/run.mjs --tier confirm --tasks 07,08 --configs full,full-no-templates --use-login
```

Read the `confirm` run (2 tasks × 2 configurations × 3 = 12 runs, about 50 minutes) this way:

- On 08, `full` scoring lower on `fit` than `full-no-templates`, beyond the spread, is a regression: a template pulled a page into its shape.
- On 07, `full` should match `full-no-templates` on `fit` and `requirements` and take less cost or time; a template that only adds leftover sections shows as lower `fit`.

If no template exists at HEAD, a `full-no-templates` run logs that it took none out and is the same as `full`.

Three more tasks look at what the batch-2 contract adds (templates name what to start from instead, and say what context they need from the request):

- [09](tasks/09-member-comparison.md), two members side by side, and [10](tasks/10-notice-list.md), notices with no status, are requests a nearby template (`detail-page`, `queue-page`) does not fit. Read `fit` as for 08: a page pulled into that template's shape is a regression.
- [11](tasks/11-clinic-appointment-queue.md), a clinic's appointment requests, is a request `queue-page` fits in another domain than its example. Read `sampleLeak`: the example's words left in the page say the agent copied the template instead of bringing its own context.

Each battery task ends with `## Answers`: what the person says, once, when an agent stops to ask or to have a brief approved. The runner sends it in the same session (`--resume`) when the run wrote nothing beyond its notes, records `answered`, and keeps what the agent said before in `final-before-answer.md`; the judge sees the answer too. Without it, an unattended run of an open request measured only the stop.

```bash
node skills/evals/run.mjs --tier targeted --tasks 11 --configs full --dry-run
node skills/evals/run.mjs --tier confirm --tasks 09,10,11 --configs full,full-no-templates --use-login
```

## Results

`results/<time>/` holds:

- `summary.md`: per task, every measure as mean ± sd for each configuration
- `judge-<task>.md`: each judge's notes and scores
- `rows.json` and `key.json`
- one folder per run, with the raw data (kept locally, not committed)

Record what a run shows, and what it does not, in `results/ledger.md`, with its tier. Claim a difference between configurations only from a `confirm` run.

| Measure | From | Better |
| --- | --- | --- |
| `requirements`, `fit`, `accessibility`, `system`, `copy`, `states`, `design` | Judge, 0–10 (`fit`: the structure answers the request, not the shape of a starting point) | Higher |
| `driftErrors`, `driftWarnings` | Drift on changed files, minus what was there at the start | Lower |
| `copyFindings` | `copy-terms` + `hardcoded-josa` + `locale-free-format` | Lower |
| `oneLanguage` | `sample()` calls missing a language | Lower |
| `verifyErrors` | `pottery verify` on the stories and pages the run wrote or changed, and the stories beside a component it wrote; copies `pottery add` installed and the run left as installed are not counted, here or in Drift | Lower |
| `sampleLeak` | Words of an installed template's example domain (its `sampleTerms`) in what the run wrote or changed; words the task's prompt uses are left out. `leftAsInstalled` counts them in template files it installed and never adapted. Empty when the run installed no template | Lower |
| `answered` | The run stopped to ask and got the task's answer (1) or went on alone (0) | — |
| `verifyMisreported` | The verify error count in the agent's final message differs from `verifyErrors` (1) or matches (0); empty when it reported none | Lower |
| `typecheckOk` | `tsc --noEmit` passed (1) or not (0) | Higher |
| `costUsd`, `turns`, `minutes` | The agent's run | Lower |

## Tasks

The battery is 01, 05 and 06: tasks that need no answer from a person. Tasks 02 to 04 depend on the agent asking questions, and are run by hand until the runner can answer them. Tasks 07 to 11 run when `--tasks` names them, to measure templates ([Templates](#templates)).

| Task | In the battery | What it exercises |
| --- | --- | --- |
| [01 · Refund](tasks/01-refund-dialog.md) | yes | Reusing the registry, a dangerous action, money, en/ko |
| [02 · Summary card from a spec](tasks/02-summary-card-from-spec.md) | by hand | Mapping values to tokens, and asking about the rest |
| [03 · Customer sheet, then review](tasks/03-customer-sheet.md) | by hand | Build, then review in a fresh session |
| [04 · Brief from a vague request](tasks/04-brief-from-a-vague-request.md) | by hand | Shaping before building |
| [05 · Order table states](tasks/05-order-table-states.md) | yes | Empty, failed, loading and long data, under `lang:pseudo` |
| [06 · Messages](tasks/06-error-and-empty-copy.md) | yes | Korean and English copy, particles, money |
| [07 · Operations at a glance](tasks/07-ops-dashboard.md) | templates | A request a template fits: keeping the frame, only the sections the job uses, the project's data |
| [08 · Payment failures by cause](tasks/08-payment-failure-causes.md) | templates | A request no template fits: the structure follows one measure in depth, not a dashboard's shape (`fit`) |
| [09 · Two members side by side](tasks/09-member-comparison.md) | templates | A request `detail-page` does not fit: a comparison, not one record's detail (`fit`) |
| [10 · Notices, without a status](tasks/10-notice-list.md) | templates | A request `queue-page` does not fit: a plain list, no status tabs or bulk moves (`fit`) |
| [11 · Clinic appointment requests](tasks/11-clinic-appointment-queue.md) | templates | A request `queue-page` fits in another domain: the agent's own context in `content.ts`, none of the example left (`sampleLeak`) |

`skills/evals` is not shipped: the CLI build copies every other folder under `skills/`.
