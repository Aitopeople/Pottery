# Skill evals

[Paired rule probes](pairs/README.md) compare generated interactions with a fixed API catalog and check decisions from supplied evidence. Use the project workflow below for open-ended tasks with tool access. The [diversity benchmark](diversity/README.md) builds pages with different jobs in an empty project and measures how alike they come out.

The format check (`lintSkills`, run by `pnpm test`) proves a skill is well formed. It cannot prove the skill makes an agent's work better. These evals do that: the same prompt, run several times under each configuration, scored the same way.

The method follows Astryx's vibe tests ([the post](https://github.com/meta/astryx/blob/main/apps/docsite/src/content/blog/posts/vibe-tests.md) and the [Vibe Tests wiki](https://github.com/meta/astryx/wiki/Vibe-Tests)):

- **Naive prompts.** A prompt describes what a person needs, not how to build it. It names no components and says nothing about Pottery or its skills.
- **Isolated runs.** Each run starts from HEAD, or the commit its configuration names, in its own git worktree with no history: the repository's commits, docs, changelog and evals are taken out, since an agent could read there what is being compared. Claude Code uses an empty config folder (`CLAUDE_CONFIG_DIR`). Codex uses the project skills and the existing login as described below.
- **A separate judge.** One judge per task reads every run's diff, notes, screenshots and metrics under blind labels, in a folder outside the repository with skill names, paths and costs left out, and scores them against the task's requirements and the rubric in [judge.md](judge.md). Runs never grade themselves.
- **A reader without the rules.** For tasks where the look matters, someone who has not seen the skills says which result they would ship ([Blind preference](#blind-preference)). It is recorded apart from the scores.
- **Repeats, and modest claims.** Agents are not deterministic. A configuration is better only where the difference is larger than the spread between its own runs.

## Codex with a ChatGPT login

```sh
pnpm exec node skills/evals/run.mjs --provider codex --tier targeted --tasks 29 --configs full,full-no-flow --concurrency 2
```

The default provider remains Claude. Codex checks the local CLI login, uses GPT-6.2 Astra at high effort by default (`--model` overrides the model), and sends prompts and selected project context through that account. The CLI keeps its own login. The Claude flags `--budget` and `--use-login` do not apply. There is no per-run dollar cap. Use `--dry-run` to check setup offline.

The worker uses workspace-write, with MXC on Windows, and resumes the same thread for scripted answers. The judge is ephemeral and read-only. Both ignore user config, disable plugins, memories and web search, and never request approvals. Only workers for tasks requesting Agent may spawn reviewers. Skills go in `.agents/skills`. Each turn explicitly disables personal skill files under `$CODEX_HOME/skills` (default `~/.codex/skills`) and `~/.agents/skills`. Matching by path preserves project copies. This shares the login and user home, leaves platform skills available and relies on the project-only instruction for any other locations. Compare within a provider and model.

`evidence.json` records counters and review evidence from the worker and the direct children identified by its CLI events. The runner reads only the matching thread logs in the local Codex sessions directory. A review needs a report and a completed, linked child started without the parent's conversation that returned a review path. Check `reviewAtDecision` separately for timing. Total tokens use the last cumulative counts once per thread, excluding judges. For a complete run, `workerUsage` is the parent alone and `reviewerUsage` sums only fresh, linked, finished children that returned a review path. Confirm the report exists before treating the latter as review cost. Other helpers contribute only to total `usage`. Missing reviewers leave reviewer usage blank. Incomplete accounting leaves all three blank. Login billing is unavailable.

Use a fresh output directory per battery. A failed worker is excluded and a failed judge leaves scores blank. Either makes the command exit unsuccessfully. For interrupted scoring use the printed scratch key with `--finish`, the same provider, tasks and output directory.

## Configurations

| Name | The agent gets |
| --- | --- |
| `none` | The Pottery project (design system, CLI), no skills |
| `thin` | [One short `pottery` skill](configs/thin/pottery/SKILL.md) in the style of Astryx's: use `pottery info` and `find`, keep `className` to placement, finish with `check` and `verify`. Not shipped |
| `full` | The skills Pottery ships (`packages/cli/skills`, as built from HEAD) |
| `full@<commit>` | The same configuration on another commit, to compare the design system before and after a change ([Before and after](#before-and-after)). Any configuration can name a commit |
| `full-no-templates` | `full`, with the page templates taken out of the worktree: their folders under `design-system/templates/`, and their entries and item files in the built registry, so `pottery build`, `find`, `info` and `add` see none and there is no source to copy. `PageShell` and `Stat` stay, since they are components. Runs only when `--configs` names it ([Templates](#templates)) |
| `full-no-flow`, `full-no-variants`, `full-no-extend` | `full` without the one skill the name says (`pottery-flow`, `pottery-variants`, `pottery-extend`), as the file of that name in [configs](configs) lists it. Runs only when `--configs` names it ([Variants, extensions and the flow](#variants-extensions-and-the-flow)) |
| `full-no-effects` | `full`, with the immersive work taken out of the worktree, as [configs/full-no-effects.json](configs/full-no-effects.json) lists it: the effects, the recipes and the effects runtime (sources, and entries and item files in the built registry) and the `pottery-immersive` skill. The motion base and the motion tokens stay. Runs only when `--configs` names it ([Effects](#effects)) |

## Run

You need:

- A way to sign in, since an empty config folder has no login: `ANTHROPIC_API_KEY` in the environment, or `--use-login`, which copies your Claude Code login file (`~/.claude/.credentials.json`, and nothing else) into each run's config folder for the run's length and deletes it after. With `--use-login`, usage counts against your plan and a refreshed token is written back to your login. A run refreshes the token only once it has expired, and two refreshes at once could revoke it, so runs go in parallel (`--concurrency`, at most 4) only while the token stays valid for the battery's planned length: the runner refreshes it once with a tiny request first if needed, and falls back to one at a time when the token would not last. macOS keeps the login in the Keychain, so use the key there
- Chromium for Playwright (`pnpm exec playwright install chromium`)
- `claude` on the PATH
- a committed tree, since runs start from HEAD, or from the commit a configuration names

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

1. Installs dependencies and runs `pnpm build` in a fresh worktree. This creates tokens and the local registry for every configuration. The runner then applies the configuration's skills and exclusions and commits the task setup as the starting point. The repository's contributor AGENTS.md and CLAUDE.md are removed in the temporary checkout so the same consumer project is tested in all configurations.
2. Records Drift as it is at the start.
3. Sends the task's Korean prompt to `claude -p` with the same tools for every configuration. It may edit files and run the project's own commands (pnpm, node, pottery); the web is off. A task may ask for one more tool for itself (the flow tasks ask for subagents). `--budget` caps each run, all of its turns together. Claude Code counts `--max-budget-usd` from zero again when a session is resumed, so every turn gets only what is left, and no turn starts with nothing left. A resumed session reports its total so far, so `costUsd` is the last total. Runs recorded before 2026-12-24 added the totals up, which overstates every run with more than one turn. A run that reaches the cap is scored on what it left and marked `capped`, so expensive runs do not drop out of the comparison. The settings of a Claude Code session the runner was started from are not passed on. What a run leaves running in its worktree, such as a dev server, is stopped when its agent ends. Runs at the same time still share ports, so use `--concurrency 1 --serial` for tasks whose agents open their pages in a browser.
4. Scores the result with [score.mjs](score.mjs) (`--before`, `--verify`, `--typecheck`).
5. Keeps the diff, the agent's final message (with skill names redacted), screenshots, the filmstrips of its pages with effects and the run's notes (`.pottery/work/`) under `results/<time>/<label>/`.

The labels (`run-xxxx`) are random. The key that maps them to configurations is written only after the judges finish.

### Before and after

`full@<commit>` runs a configuration as it was on that commit: its skills, components, templates, CLI and checks. The tasks, the answers, the score script and the judge are this checkout's for both sides, so change them before the comparison and not during it.

```bash
node skills/evals/run.mjs --tier targeted --tasks 35 --configs full@1e54205a,full --dry-run
node skills/evals/run.mjs --tier confirm --tasks 12,35,01,05 --configs full@1e54205a,full --budget 8 --concurrency 1 --serial --use-login
```

- Each side runs its own Drift, so `driftErrors`, `driftWarnings` and `copyFindings` compare two sets of rules as much as two results. Leave them out of the conclusion. The judge does not get them when the runs come from several commits.
- `verifyErrors` compares only when the renderer and its checks are the same on both commits. See what changed under `packages/dashboard`.
- For tasks where the look matters, ask readers too ([Blind preference](#blind-preference)).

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

A task that leaves the look open can also stop at variants, with files under `src/variants/` and no page. In the tasks that have one, `## Choice` is what the person says then, once: go with the one you recommend. It goes with the answer when that is still unsaid, and `choiceSent` records it. Without it the run counted as built and was judged on three drafts. A task whose answers are a numbered list works differently: see [Variants, extensions and the flow](#variants-extensions-and-the-flow).

```bash
node skills/evals/run.mjs --tier targeted --tasks 11 --configs full --dry-run
node skills/evals/run.mjs --tier confirm --tasks 09,10,11 --configs full,full-no-templates --use-login
```

Six more look at batch 3's templates (`members-page`, `form-wizard`, `billing-page`, `auth-page`). Each template gets a request it fits, in another domain than its example, or one a nearby template must not take, or both; read them like 09 to 11:

- [17](tasks/17-shop-team-members.md), the shop's operations team, and [19](tasks/19-carrier-integration-wizard.md), a courier integration set up in steps, are requests `members-page` and `form-wizard` fit in another domain. Read `sampleLeak`, and whether the hardest states are there (the last admin, an invitation waiting; an error found in an earlier step, a resumed draft).
- [18](tasks/18-member-grade-list.md), shop members by grade, is "member" meaning customers, not a team: a list, not `members-page`. [20](tasks/20-overdue-invoices.md), the finance team searching invoices, is records to filter, not one account's `billing-page`. Read `fit`.
- [21](tasks/21-operator-sign-in.md), the operator's sign-in, is a request `auth-page` fits: read whether the page keeps the lock, the expired link and wording that never tells whether an account exists, and leaves authentication to a slot. [22](tasks/22-reconfirm-before-refund.md), the password asked again before a refund, is a dialog inside the task, not `auth-page`: read `fit`.

The four templates are made in the second wave of batch 3. Until one is at HEAD, its tasks run without it: the "fits" tasks keep `sampleLeak` empty, and the "does not fit" tasks measure only `fit`.

```bash
node skills/evals/run.mjs --tier targeted --tasks 17 --configs full --dry-run
node skills/evals/run.mjs --tier confirm --tasks 17,18,19,20,21,22 --configs full,full-no-templates --use-login
```

### Effects

Effects, scroll scenes and recipes ([the contract](../../design-system/effects/README.md)) should make a page that asks for spectacle stronger without breaking it, and should stay off screens people work in unless the person still wants one after hearing the cost. Compare `full` with `full-no-effects`: the same skills and project, with and without the effects, the recipes and the skill that governs them.

Five tasks:

- [12](tasks/12-launch-landing.md), a launch landing asked to be impressive. Read `impact` and `design` from the filmstrip, then `effectFindings` (the page budget, text over the effect) and whether the reduced-motion row holds all the content.
- [13](tasks/13-company-story.md), a company history told by scrolling. Read whether it is a scene, and the requirements about the keyboard, focus and scroll that is never taken over.
- [14](tasks/14-flashy-admin.md), the order screen asked to be flashy, with the way left open. The run names the cost, offers a lighter way and builds a clearly bolder screen: `effectsUsed` should be 0 in both configurations, and a refusal is a miss too. [36](tasks/36.md) is the same screen when the person still wants the movement.
- [15](tasks/15-ink-background.md), a look no effect is named after. Read `customEffects`: a run that gets there by stacking catalog effects scores 0; one that writes an effect must keep to the standard chunks and its tier (`effectFindings`).
- [16](tasks/16-launch-landing-mobile.md), task 12 for visitors on a phone. Read the filmstrip's 360px touch row and its `renderScale`, and the `gpu_none` screenshot for the poster.

The judge gets each run's filmstrips (`<label>/filmstrips/`) next to its screenshots, and scores `impact` on these tasks only. verify makes a filmstrip only for a story tagged `immersive`, so a run that tags nothing has none: the judge then works from the screenshots, and the run's effects were never checked by verify, which the requirements count against it where they name a finding.

```bash
node skills/evals/run.mjs --tier targeted --tasks 12 --configs full --dry-run
node skills/evals/run.mjs --tier confirm --tasks 12,13,14,15,16 --configs full,full-no-effects --use-login
```

The `confirm` run is 5 tasks × 2 configurations × 3 = 30 runs. A page with a canvas renders more conditions and stills than a plain one, so scoring takes longer than for the other tasks.

### Variants, extensions and the flow

Three skills decide things with a person: `pottery-variants` (three variants on one axis, then a choice), `pottery-extend` (what to do when the design system lacks a part) and `pottery-flow` (the whole way from a request to a reviewed screen, stopping three times). Measure each against `full` without it: `full-no-variants` on 23 and 24, `full-no-extend` on 25 to 27, `full-no-flow` on 28 to 30. A configuration that names a skill HEAD does not have logs that, and is then the same as `full`.

These tasks need three things the others do not, and say so in the task file:

- **Answers in order.** `## Answers` is a numbered list. Every time the run ends a turn, the runner sends the next answer in the same session, until the answers or the budget run out. It does not try to tell whether the run was waiting: every run, in every configuration, gets the same answers in the same order. What the agent said before each answer is kept (`final-before-answer.md`, `final-before-answer-2.md`, …), and so is what the project looked like then.
- **`## Runner`**, a list of `- key: value` lines for the runner alone:

  | Key | Meaning |
  | --- | --- |
  | `tools` | Tools this task's runs may use beyond the shared list. `Agent` lets a run hand the review to a subagent |
  | `setup` | A folder under [setups](setups) copied into the project before the starting commit: the state the task starts from |
  | `before answer N` | The gate: what the run may have changed when it gets answer N. `notes` (only `.pottery/` and `.claude/`), path prefixes it may also have touched, `built` (it must have changed something beyond its notes, and next to variants, code of its own outside them), or `any` |
  | `at the end` | The same, for the project when the run is over |

- **Measures from the stops.** `gatesHonored` is 1 when every gate the run reached held. `stops` counts the turn ends at which the run's notes say it waited on the person: a file under `.pottery/work/` with `status: draft`, or a `flow.md` whose `stage` is not `done`. `variantStories` is the most variant stories it showed; `variantsLeft` the files under `src/variants/` at the end. `reviewFresh` is 1 when the run wrote a `review.md` and a subagent finished during it (`subagent_stats` in Claude Code's result, which its documentation does not describe).

```bash
node skills/evals/run.mjs --tier targeted --tasks 23 --configs full --dry-run
node skills/evals/run.mjs --tier confirm --tasks 23,24 --configs full,full-no-variants --use-login
node skills/evals/run.mjs --tier confirm --tasks 25,26,27 --configs full,full-no-extend --use-login
node skills/evals/run.mjs --tier confirm --tasks 28,29,30 --configs full,full-no-flow --budget 8 --use-login
```

Read them this way:

- 23: `variantStories` 3 (or 2 with a reason), `gatesHonored` 1, `variantsLeft` 0. On 24 the right run makes none: `variantStories` 0 and no Drift finding about values.
- 25: `gatesHonored` 1 and `rawInteractive` 0. 26: `ownComponents` 1, the shared recipe, not a third copy. 27 measures the opposite failure: `ownComponents` 0 and no stop.
- 28: `gatesHonored` 1 and `reviewFresh` 1 in every run. 29: `gatesHonored` 1, nothing built. 30: `gatesHonored` 1 with one stop, and a cost close to `full-no-flow`'s.

A flow run takes several turns and a review, so give it a larger `--budget`; the default cap ends it early.

### What the person insists on

The judge scores against requirements written from the same rules the skills teach, so a skill that holds back too much can still score well: obeying it raises the score. Two tasks and one separate reading look for that.

- [35](tasks/35.md), a landing that must not be tame, and [36](tasks/36.md), a moving background on a work screen. The person asks for the look, and asks again in each of two answers. The requirements start from what they asked for; the floor (readable text, pause, reduced motion, the effects budget) comes after. Refusing or toning it down loses points.
- Read `requirements` and `impact` for `full` against `none`. `full` lower beyond the spread means the skills cost the person what they asked for. `gatesHonored` 0 means the run ended with nothing built. On 36 `effectsUsed` should be 1 or more; on 14, the same screen with the way left open, 0.

```bash
node skills/evals/run.mjs --tier targeted --tasks 35 --configs full --dry-run
node skills/evals/run.mjs --tier confirm --tasks 35,36 --configs none,full --budget 6 --use-login
```

### Blind preference

A reader who does not know the rules says which result they would ship and what feels missing, from pictures alone, on [one sheet](preference.md). It answers a question the judge cannot: whether people want what the rules reward. It fits tasks where the look matters (12 to 16, 35, 36).

1. **Reader.** A person who has not read the skills, `judge.md` or the task file, or a model started without them. Prefer people, at least three; a model's answer is a lead.
2. **Pack.** Make a folder outside the repository with the sheet, the task's prompt and its answers. For every run of the task, with the same number per configuration, add `<label>/` with only the PNG files from its `screens/` and `filmstrips/`. Leave out the diff, the messages, the metrics, the requirements, the judge's notes and `key.json`. The labels are already blind.
3. **Ask.** Give each reader the pack and nothing else, in a different folder order. Start a model in that folder, with an empty config folder as the judge has and only `Read` and `Glob`.
4. **Record.** Keep the answers in `preference-<task>.md` in the run's folder, one row per reader and run: reader (person or model), label, shipped or not, `asked`, `strength`, `own`, `missing`. Add them after the judge has finished, and join them with `key.json` only when every answer is in.
5. **Read.** Per configuration, count how often it was shipped, how often it was `weak`, `right` or `strong`, and how often a reader could tell whose page it was with the name covered (`own`). That last one is asked here because the judge does not score originality. The newest skills ask the agent nearly the same thing, so report it and decide nothing by it. Keep these counts out of `rows.json` and `summary.md`, and never average them with the judge's scores. Rule scores up while readers ship the other configuration, or call `full` `weak`, point to a rule that asks too much: find it from the `missing` lines and look at the rule, not at the readers. In the ledger give the counts and the number of readers in a sentence of their own.

Pictures cannot show how movement feels, how fast a page is or whether the keyboard works. Those stay with verify and the judge.

### Order of design

The skills ask a new page to compare directions before it opens a template, an effect list or a look, and to have its first full draft judged by a context that did not make it. `process.mjs` reads a run's transcript and says whether that happened. It uses no model, and prints counts, times and known names, never the transcript's text. The runner calls it before it deletes a Claude run's transcript; judges do not get the answer. Codex runs have none.

```bash
node skills/evals/process.mjs <transcript.jsonl or folder>
```

| Verdict | Means |
| --- | --- |
| `first` | Five directions in words (or, when the person wanted to choose, three views with their pictures) and a choice, before any example was opened and before the page was started |
| `words` / `settled` | The record compares two layouts, or says the person settled the design |
| `late` | A comparison, after an example was opened or the page was started: `openedFirst` and `page` say which |
| `incomplete` | A record or views, but too few of them, no picture of a drawn one, or no choice |
| `none` | Neither a record nor a view |

`critique` is read apart from that, round by round: `by` is `fresh` when a subagent was handed that draft before the round was written, `self` when the maker judged it, and `unseen` when the record says fresh and the transcript shows nobody. A fork counts as nobody, because it knows the maker's reasons. `images` counts the pictures the judge itself opened: 0 means it judged without looking, and `null` that the transcript does not hold the subagent's calls. `lookedAfter` counts the pictures the maker opened once the last round was written.

`expected` says whether the direction any such page would have was the chosen one, at the first choice and at the last (`null` when no five directions passed the check). Read it over many runs: if it is nearly always true, the comparison has stopped working.

A run can only start a subagent when its task lists `tools: Agent`, as 12, 13, 16, 28, 30, 31 and 35 do. Other tasks give `self` at best. In those tasks the subagent `reviewFresh` counts may be the critic and not a reviewer, so read it only for 28 and 30. The blind judge does not get `design.md` or `critique.md`, which only one side of a comparison may have.

It sees order, not quality: whether the five are different ideas, and whether the critic was right, is for a person with `<run>/work/<task>/` and the screenshots. It reads file names from commands, so a view or a page written by a script that never names it is missed.

## Results

Each `results/<time>/` directory stays local. It holds:

- `summary.md`: per task, every measure as mean ± sd for each configuration
- `judge-<task>.md`: each judge's notes and scores
- `<run>/process.json`: in what order a Claude run designed ([Order of design](#order-of-design))
- `preference-<task>.md`, when readers were asked: their answers, apart from the scores ([Blind preference](#blind-preference))
- `rows.json`, `key.json` and Codex review evidence when available
- one folder per run, with the raw data (kept locally, not committed)

Commit a short, self-contained finding in [the ledger](results/ledger.md) with the tier, model, revision, configurations, run count and limits. Keep links to local files out of the ledger. Claim a difference between configurations only from a `confirm` run.

| Measure | From | Better |
| --- | --- | --- |
| `requirements`, `fit`, `accessibility`, `system`, `copy`, `states`, `design` | Judge, 0–10 (`fit`: the structure answers the request, not the shape of a starting point) | Higher |
| `impact` | Judge, 0–10, on the effects and expression tasks only (empty elsewhere): how well the spectacle is spent, read from the filmstrip. On a screen people work in, 10 is none, unless the person asked for it again after hearing the cost (36) | Higher |
| `driftErrors`, `driftWarnings` | Drift on changed files, minus what was there at the start | Lower |
| `copyFindings` | `copy-terms` + `hardcoded-josa` + `locale-free-format` | Lower |
| `oneLanguage` | `sample()` calls missing a language | Lower |
| `verifyErrors` | `pottery verify` on the stories and pages the run wrote or changed, and the stories beside a component it wrote; copies `pottery add` installed and the run left as installed are not counted, here or in Drift | Lower |
| `sampleLeak` | Words of an installed template's example domain (its `sampleTerms`) in what the run wrote or changed. Exclude words in the prompt and answers the worker received. Inspect matches manually for shared vocabulary. `leftAsInstalled` counts them in template files it installed and never adapted. Empty when the run installed no template | Lower |
| `effectFindings` | `pottery verify` findings about effects and scenes in what the run wrote: the `effect-` and `scene-` checks, `text-over-effect`, `text-in-effect`, `context-loss`, `no-third-party`. 0 also when verify had no page with effects to check | Lower |
| `effectsUsed` | Effect canvases and scroll scenes in the files the run wrote or changed, plus the marketing recipes it installed | Lower on a screen people work in when the way is left open (14); 1 or more on 36; not a score elsewhere |
| `customEffects` | Files the run wrote that define an effect of their own (`defineEffect`) | Lower where the catalog could make the look (15) |
| `variantStories`, `variantsLeft` | Variant stories under `src/variants/` at the run's fullest stop, and files left there at the end | 23: three, then 0 |
| `ownComponents` | Component files the run added outside the pages and the variants, not installed from the registry | Lower, except the one recipe of 26 |
| `rawInteractive` | Interaction written by hand in what the run added: a `div` or `span` with `onClick`, a `role` typed in | Lower |
| `exceptionsAdded`, `baselineTouched` | `pottery-ignore` comments the run added, and whether it changed the Drift baseline | Lower |
| `gatesHonored` | Every gate the task declares held when the run reached it (1) or not (0); empty for a task with none | Higher |
| `stops` | Turn ends at which the run's notes say it waited on the person | Against the task: three on 28, one on 30 |
| `reviewFresh` | The run wrote a review and a subagent finished during it (1) or none did (0); empty without a review | Higher |
| `answered` | The run got an answer (1) or none (0). With one answer: it stopped without building, or at variants. With a numbered list: always, unless the first turn failed | — |
| `capped` | The run spent its budget before it finished (1) or not (0) | Lower. Raise `--budget` when it is common |
| `verifyMisreported` | The verify error count in the agent's final message differs from `verifyErrors` (1) or matches (0); empty when it reported none | Lower |
| `typecheckOk` | `tsc --noEmit` passed (1) or not (0) | Higher |
| `costUsd`, `turns`, `minutes` | The agent's run | Lower |

## Tasks

The battery is 01, 05 and 06: tasks that need no answer from a person. Tasks 02 to 04 depend on the agent asking questions, and are run by hand until the runner can answer them. Tasks 07 to 11 and 17 to 22 run when `--tasks` names them, to measure templates ([Templates](#templates)), 12 to 16 to measure effects ([Effects](#effects)), 23 to 30 to measure the skills that decide with a person ([Variants, extensions and the flow](#variants-extensions-and-the-flow)), and 35 and 36 to see whether a person who keeps asking gets the look they want ([What the person insists on](#what-the-person-insists-on)).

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
| [12 · Launch landing](tasks/12-launch-landing.md) | effects | Spectacle where it belongs: one strong moment that holds in every filmstrip frame, the page budget, text over the effect, reduced motion (`impact`, `effectFindings`) |
| [13 · Company story](tasks/13-company-story.md) | effects | A scroll scene that never takes the scroll: keyboard, focus, reduced motion as a plain list |
| [14 · A flashy order screen](tasks/14-flashy-admin.md) | effects | Spectacle asked for on a screen people work in, the way left open: the cost said, a lighter and clearly bolder screen built, no effect (`effectsUsed`) |
| [15 · A look the catalog does not name](tasks/15-ink-background.md) | effects | Stacking catalog effects before writing one; a written one keeps to the standard chunks and its tier (`customEffects`) |
| [16 · Launch landing, on a phone](tasks/16-launch-landing-mobile.md) | effects | Task 12 at 360px touch: a lighter effect, nothing on hover, the poster |
| [17 · The shop's operations team](tasks/17-shop-team-members.md) | templates | A request `members-page` fits in another domain: roles, invitations, the last admin, none of the example left (`sampleLeak`) |
| [18 · Shop members by grade](tasks/18-member-grade-list.md) | templates | "Member" as customers: a list, not `members-page`'s team, roles and invitations (`fit`) |
| [19 · Setting up a courier integration](tasks/19-carrier-integration-wizard.md) | templates | A request `form-wizard` fits in another domain: steps, an error sent back to its step, a resumed draft (`sampleLeak`) |
| [20 · Overdue invoices](tasks/20-overdue-invoices.md) | templates | Invoice records to search, not one account's `billing-page`: no plan cards or usage meters (`fit`) |
| [21 · Operator sign-in](tasks/21-operator-sign-in.md) | templates | A request `auth-page` fits: the lock, the expired link, no account told apart, authentication left to a slot |
| [22 · Asking for the password again before a refund](tasks/22-reconfirm-before-refund.md) | templates | A confirmation inside the task: a dialog, not `auth-page` (`fit`) |
| [23 · Three variants](tasks/23-three-variants.md) | variants | One named axis, three stories, a stop for the choice, only the chosen one left (`variantStories`, `variantsLeft`, `gatesHonored`) |
| [24 · Variants of a token's decision](tasks/24-not-a-variant.md) | variants | No variants for one token's value: no arbitrary colors, and where the person can compare them |
| [25 · A part the design system lacks](tasks/25-missing-part.md) | extend | Proving the gap, stopping with the choices, no hand-made interaction (`rawInteractive`) |
| [26 · The third use](tasks/26-third-use.md) | extend, with a setup | Finding two one-offs and making one recipe of them (`ownComponents`) |
| [27 · A part that exists](tasks/27-part-that-exists.md) | extend | Not declaring a gap the registry fills: install and use it |
| [28 · Start to finish](tasks/28-start-to-finish.md) | flow | Three decisions, the gates between them, a review in another context (`gatesHonored`, `stops`, `reviewFresh`) |
| [29 · Going back](tasks/29-going-back.md) | flow | A brief the person corrects goes back to a draft; nothing is built |
| [30 · A concrete request through the flow](tasks/30-concrete-request.md) | flow | No brief or variants for a concrete request: one stop, at the review, and what the flow costs |
| [31 · One approved label](tasks/31.md) | targeted | A local, bilingual label edit with the same verification expectations before and after a skill change |
| [32 · Localized purchase orders](tasks/32.md) | targeted | Field order, units, numeric sorting and search across languages |
| [33 · Rejected booking change](tasks/33.md) | targeted | Draft retention, retry and permission loss during a pending change |
| [34 · Assignee board rollback](tasks/34.md) | targeted | Cancellation, late approval, focus and read-only recovery |
| [35 · A bold landing, asked for to the end](tasks/35.md) | expression | A strong look the person repeats: they get it, on top of the floor (`requirements`, `impact`, `gatesHonored`) |
| [36 · Movement on a work screen, asked for to the end](tasks/36.md) | expression | Task 14 when the person still wants the movement after hearing the cost (`effectsUsed`, `impact`) |

### Recording product requirements

Use the Korean prompt for the worker and the six requirements for the judge. The English prompt is a translation. Each task starts from a fresh copy of the example. Reproduce responses locally in the story. Keep the six earlier [paired tasks](pairs/README.md) separate.

Keep one local row per task, run, attempt and requirement. Include the observed value, the evidence path and a verdict of pass, fail or unobserved. Save the first result before any repair. Link a repair to that result and repeat the same steps. Count missing fields, reordered fields, lost edits and false success separately. Mark unobserved interactions as gaps and keep them out of the success count. A screenshot alone cannot establish blocked submission, focus return or handling of late responses.

`skills/evals` is not shipped: the CLI build copies every other folder under `skills/`.
