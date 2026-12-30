# Contributing

Thanks for helping. Pottery is early: issues that describe a real design-system workflow are as useful as code.

## Setup

Node 22.18+ and pnpm 12 (`packageManager` pins the exact version; an older pnpm switches to it on its own).

```bash
pnpm install
pnpm build
pnpm test
```

`pnpm build` builds the packages, generates the design-system tokens and registry, then populates `tests/consumer`. Use `pnpm build:packages` to refresh shared outputs without repopulating that consumer. With the CLI built, `pnpm --dir design-system build` refreshes the design system alone.

### Maintaining the catalog and guides

- Start with [AGENTS.md](AGENTS.md) and the [documentation index](docs/README.md). Update both root READMEs when onboarding changes. Check sample commands against the built CLI in a configured project.
- Keep shared defaults in [Foundations](design-system/FOUNDATIONS.md). Maintain optional bilingual topics, groups and capability links in [discovery.json](design-system/discovery.json). Patterns explain choices and can link to several components.
- Keep component behavior, verification cases and optional examples together in [the component contract](docs/components.md#reading-a-component-contract). Preserve IDs for deep links. Use one English component specification. Check Korean search and dashboard text separately.
- For prose-only edits inspect the diff, check affected links and run `git diff --check`. Keep historical results labeled with their scope. Record changes awaiting publication in the unreleased section of the [changelog](CHANGELOG.md).

Commit source files, including `registry-item.json` and the tracked token JSON. The generated `design-system/registry/` stays local. Packing rebuilds it and ships the current version. Use the matching package or release tag for older versions. Keep detailed skill evaluations local and commit findings in [the ledger](skills/evals/results/ledger.md).

| Command | Runs |
| --- | --- |
| `pnpm test` | The unit and component tests, without the slow ones |
| `pnpm test:changed` | Only the tests that import a file changed since the last commit: use it while you work |
| `pnpm test:slow` | The tests that start a browser or a dev server (`*.slow.test.ts`) |
| `pnpm test:all` | Everything; CI runs this |
| `pnpm clean:temp` | Remove abandoned marked test directories for this checkout. Test startup also does this. Shared caches, profiles and unmarked files stay in place. |
| `pnpm test:failed` | The tests that failed last time |

pnpm 12 does not install a package version until it has been public for a day (`minimumReleaseAge`). A version released today fails to resolve until tomorrow; leave the setting on.

To work on the dashboard against the generated test consumer:

```bash
cd tests/consumer && pnpm pottery dev
```

## Choosing checks during development

Run the plan in the consumer. Include `--base <ref>` for committed changes. Without comparable Git history, name the installed files or story IDs. Check the affected page and the story with its providers, including narrow layouts and changed locales. Preserve behavior and accessible names.

Use quick checks while editing. Finish with an ordinary affected check. Add `--stress` for shared layouts or missing narrow tags and `--set full` for engine, keyboard or language-order risks. Include failure and recovery. For keyboard changes use actual key presses and assert visible focus. Respect user deferrals and report new renders, retained evidence, unknown dependencies and missing conditions separately.

| Stage | Example | Evidence |
| --- | --- | --- |
| Plan | `pnpm exec pottery verify --changed --plan --format json` | Selected ids, estimated conditions before reuse, unresolved hints and expected image cost. No browser or screenshot writes. |
| One case | `pnpm exec pottery verify --case card.rows` | Only the installed browser checks or keyboard flow for this case. Optional `--plan` shows the selection. Ordinary case output stays in `.pottery/cache/verify-case/<id>`. This is partial development evidence. |
| Quick | `pnpm exec pottery verify --changed --quick` | Intermediate checks with the default baseline, 360px touch, Korean, contrast, actual Chromium zoom and 320px reflow, plus locked and tagged probes. Review skipped conditions. |
| Affected | `pnpm exec pottery verify --changed --base main` | Paired files, local importers and re-exports. Unpaired files retain folder fallback. For external aliases or data, name the consumers directly without Git filters. |
| Regression | `pnpm exec pottery verify src/components/ui/dialog.stories.tsx --set full --stress` | Widen only the affected scope. Compare the original failure and a valid control. Confirm keyboard, cancellation and recovery separately. |
| Release | Follow the inventory instructions below | Use fresh runs. Development checkpoints and quick checks cannot certify the release. |

A plan reads project configuration and the device matrix, then estimates tags without running stories. It includes both branches of conditional tags and all possible tags on unknown examples. PNG estimates sample up to 128 previous screenshots in the ordinary output. Raw viewport size assumes four bytes per pixel. Neither includes full-page height, filmstrips or temporary dependency copies.

For a deterministic local fixture append `--resume <key>` from the first run. Use a non-secret revision identifying installed packages and all external inputs. Change it when any untracked dependency, server response, time-dependent data or environment changes. Omit it for live data or uncertain inputs. Preserve `.pottery/cache/verify-runs` with its original screenshots. Reports can reference earlier runs there. The default output remains `.pottery/cache/verify`. Ordinary checks replace that folder, so retain evidence before running again. The queue prioritizes previously failing conditions within the new scope. Warnings, errors, missing or modified screenshots and immersive checks need fresh renders. Inspect `reuse`, `coverage` and `notChecked` separately.

For long browser runs, the programmatic `runVerify` option `onRender(snapshot)` can record completed renders in a local journal. Keep snapshots and screenshots out of Git. Use the final report for coverage and filmstrip findings. An interrupted journal only covers the completed renders.

When a value can outgrow a custom panel, mark its owner with `data-pottery-contain` in the story. Inspect the actual content edges at 200% browser zoom. Include a fitting case and an intentional scroller. For a keyboard story, provide `keyboardFlow` with `press` and `expectFocus` steps. Confirm that the plan selects `input:keyboard` and that the browser actually ran it. A story name alone provides no coverage.

### Testing local installation changes

Use a disposable consumer outside the checkout with an existing helper and separate theme modes. Record which workflows and devices you exercised. Keep its dependency lock, exclude private settings and use synthetic content. Run `pnpm exec pottery add badge --minimal --dry-run --json` in a configured consumer. Inspect the files and callers, then repeat the same selection with `--expect <revision>` in place of preview flags. Verify that a later edit blocks `recovery --apply` and that a fresh `recovery --json` distinguishes pending and completed changes. In a separate run stop the child process after the lock write. Compare the files, mirrors, lock and theme before and after restoration. Preserve the timing and failure of any interrupted or timed-out check alongside its rerun. Keep recovery records out of shared artifacts.

## Finishing a feature

For deterministic development fixtures use the same `--reuse <key>` on the targeted quick run and the ordinary affected run. Use a new key whenever an external input changes. This mode compares individual target conditions and intact evidence, skips uncertain dependencies and always rerenders immersive scenes. Use `--plan` to inspect estimated new and retained work. Keep `--resume` for interrupted runs with identical settings. Omit both for release evidence. If finishing now, go straight to the ordinary run. A documentation-only change with no affected previews needs no browser run.

- Run the affected typechecks and tests once on the finished change. Use `pnpm typecheck` for changes spanning packages. For uncertain impact, run the wider suite.
- Get a fresh review for consequential actions, cross-screen workflows, shared behavior or an explicit request. Keep approvals for open decisions. Check authorization, error recovery, keyboard use and focus where relevant.
- Reuse a result only if the inputs, dependencies, tool settings, targets and conditions still match. Retain original evidence. After a fix rerun affected checks. Report what passed, failed or remained unchecked.
- Use the isolated model evaluations only for a requested comparison or a release decision about the affected skills. Start with a targeted run. Keep detailed outputs local. Record findings and limitations in `skills/evals/results/ledger.md`.

## Before you open a pull request

CI runs these on Ubuntu and Windows with Node 22.18 and 26; run them locally first:

```bash
pnpm build
node .github/scripts/check-generated.mjs
cd design-system && node ../packages/cli/dist/index.js maturity && cd ..
pnpm typecheck
pnpm lint
pnpm test:all
```

## Conventions

- **Two languages.** Every user-facing string needs English and Korean: core messages in `packages/core/src/i18n`, CLI in `packages/cli/src/messages.ts`, dashboard server in `packages/dashboard/server/messages.ts`, dashboard UI in `packages/dashboard/app/messages/*.ts`. The `ko` catalogs are typed against `en`, so a missing key fails the typecheck. Use one English component spec. Keep Korean search, `i18n.ko` on registry items and `$extensions.pottery.i18n.ko` on tokens.
- **Components.** Use the component's locale support and expose `labels` for product wording. Use `sample({ en, ko })` in previews. Prefer named Lucide imports for default glyphs, with slots or `PotteryIcons` for substitutions. Size the icon, control and pointer target independently. See [component guidance](docs/components.md).
- **Maturity.** New components start at `experimental`. Promotion follows the gates in [`design-system/MATURITY.md`](design-system/MATURITY.md).
- **Skills.** A skill in `skills/<name>/` is knowledge (`## Rules`) or a procedure (`## Inputs`, `## Steps`, `## Done when`), opens with one judgment line as a quote, and ends with `## Before you finish`: a table of what to look for in the code and how to fix it. Rules have ids (`P1`, `B2`) and live in one skill; another skill names it instead of restating the rule. Maintain one English `SKILL.md` and English references. Test Korean prompts separately. `pnpm test` checks all of this, and that every command, flag, Drift rule and skill a skill names exists. Use `skills/evals` for requested comparisons or release decisions.
- **Skill handoffs.** [`pottery-flow`](skills/pottery-flow/SKILL.md) owns the order of shape, variants, build, states and independent review. Put each step's decisions in its own skill. Route open design choices to `pottery-variants` and missing parts to `pottery-extend`. The flow records approvals and reasons to skip a step in `.pottery/work/<task>/flow.md` so another session can resume.
- **Rendering checks.** `pottery verify` needs Playwright's Chromium (`pnpm exec playwright install chromium`). The Ubuntu Node 26 job installs and launches Chromium, then runs the browser tests as part of `pnpm test:all`. Jobs without the browser skip those cases. Check the actual executed totals and keep skips visible.
- **Shared UI.** Check actual browser zoom through 200% and 320 CSS px reflow independently. Inspect line breaks, the last character and the reachability of actions. Check 24px targets, keyboard focus, selection during hover and directional controls in RTL. Use `--stress` for optional root font observations on all affected targets. Programmatic selections of individual root font probes retain the `reflow`, `narrow` and `short` tags. Review observations in Drift before deciding whether to change a layout. Missing keyboard flows, service delays or engines remain gaps. Pair a regression with a failing example and a valid counterexample. For a row of cards, record the coordinates of the corresponding values and actions before and after the change. For a panel, actually reach its last control and confirm the page behind it stays put.
- **Commits.** One topic per commit, an imperative subject line, and a body that says why.

## Releases

Follow the [release workflow](.github/workflows/release.yml). Run `pnpm test:all` once for the final revision. It includes the default test projects. Check package contents and offline installation. Keep the CI matrix and maturity checks. Leave human design approval to the reviewer. Use fresh, complete evidence.

- For large release checks, create a dedicated workspace for each run outside the working checkout and the Windows user's Temp directory. Run the checks there. Set `TEMP`, `TMP` and `TMPDIR` to a subdirectory of that workspace for the verification process and its children only.
- Track both the number of temporary files and their total size before the run, periodically during it and after cleanup. Include disposable copies and their installed dependencies in these measurements.
- On success, failure or cancellation, preserve the evidence and remove only unneeded copies, dependencies and temporary files created by this run. Leave shared caches, the pnpm store and other workspaces intact. Report any leftovers and their paths.

Inspect what is installed. Run `pnpm --filter "./packages/*" --filter ./design-system pack --pack-destination <empty-dir>` and `pnpm exec node .github/scripts/check-packed.mjs <empty-dir>` after the build. The release workflow checks those same tarballs before publication. Use the packed dependencies in a clean offline app, then exercise upgrades with edited files. Keep per-run output outside the checkout.

For a full UI inventory install every component and template with examples at the default paths. Run `pnpm exec pottery verify src/components/ui src/pages --set full --stress` in that app, then `pnpm exec node design-system/scripts/inventory.mjs <prior-registry/base-ui> <app> <new-output.json>` in the checkout. Keep the original report and screenshots. An observed render does not confer design approval. Inspect missing keyboard flows, review findings and evidence from consuming screens separately.

For API compatibility, install the current UI and examples in a disposable consumer app and run `pnpm exec node design-system/scripts/contracts.mjs <old-base-ui> <candidate-base-ui> <app> <fresh-run-name>` in the checkout. From the app, run `pnpm exec tsc -p .pottery/cache/contracts-<fresh-run-name>/calls.json` and repeat with `exports.json`. Read the generated report for changed defaults, unions and optional props. Structural compatibility alone cannot verify behavior.

For each locale, capture `info --brief --json` and `find card --json` from the previous and candidate CLIs with the same installed files, before running `add`. Run `pnpm exec node design-system/scripts/cli-contracts.mjs <old-info> <new-info> <old-find> <new-find>` in the checkout. Separate response bytes from model usage. Try a changed shared file, concurrent edit and a failed history write on disposable copies. Confirm that rollback retains user edits and that held calls still typecheck.

Maintainers release by bumping the shared version in the four package manifests, adding a `CHANGELOG.md` entry, and pushing a `v<version>` tag; the Release workflow builds, tests and publishes to npm.

The workflow publishes with [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers), so there is no npm token. Each of `@ptry/cli`, `@ptry/core`, `@ptry/dashboard` and `@ptry/design-system` needs a trusted publisher on npmjs.com (package → Settings → Trusted publishing):

- Publisher: GitHub Actions; organization `Aitopeople`, repository `Pottery`, workflow `release.yml`, no environment.
- Allowed actions: tick **npm publish** (new publishers allow only `npm stage publish` by default).

A new trusted publisher expires unless it is used within 2 days, so add them shortly before the first release that uses them. Once that release succeeds, set each package's Publishing access to "Require two-factor authentication and disallow tokens".

0.1.0 was published by hand, because a trusted publisher can only be added to a package that already exists on npm.
