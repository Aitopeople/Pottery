# Contributing

Thanks for helping. Pottery is early: issues that describe a real design-system workflow are as useful as code.

## Setup

Node 22.18+ and pnpm 12 (`packageManager` pins the exact version; an older pnpm switches to it on its own).

```bash
pnpm install
pnpm build
pnpm test
```

`pnpm build` builds core → dashboard → CLI, then generates tokens and the registry. After editing the design system, run `pnpm --dir design-system build` to refresh it with the built CLI.

Commit source files, including `registry-item.json` and the tracked token JSON. The generated `design-system/registry/` stays local. Packing rebuilds it and ships the current version. Use the matching package or release tag for older versions. Keep detailed skill evaluations local and commit findings in [the ledger](skills/evals/results/ledger.md).

| Command | Runs |
| --- | --- |
| `pnpm test` | The unit and component tests, without the slow ones |
| `pnpm test:changed` | Only the tests that import a file changed since the last commit: use it while you work |
| `pnpm test:slow` | The tests that start a browser or a dev server (`*.slow.test.ts`) |
| `pnpm test:all` | Everything; CI runs this |
| `pnpm test:failed` | The tests that failed last time |

pnpm 12 does not install a package version until it has been public for a day (`minimumReleaseAge`). A version released today fails to resolve until tomorrow; leave the setting on.

To work on the dashboard against the example project:

```bash
cd examples/order-table && pnpm pottery dev
```

## Choosing checks during development

Use the [change-specific checks](AGENTS.md) for a work in progress. Group related edits, then test their combined effect. A new template should work as a standalone page with the project's preview providers as well as through its stories. For shared changes, name importing pages outside the changed directory explicitly. The `--changed` selector uses file and folder proximity.

## Before you open a pull request

CI runs these on Ubuntu and Windows with Node 22.18 and 26; run them locally first:

```bash
pnpm build
node .github/scripts/check-generated.mjs
cd design-system && node ../packages/cli/dist/index.js maturity && cd ..
pnpm typecheck
pnpm test:all
```

## Conventions

- **Two languages.** Every user-facing string needs English and Korean: core messages in `packages/core/src/i18n`, CLI in `packages/cli/src/messages.ts`, dashboard server in `packages/dashboard/server/messages.ts`, dashboard UI in `packages/dashboard/app/messages/*.ts`. The `ko` catalogs are typed against `en`, so a missing key fails the typecheck. Design-system content keeps English as the base text with Korean next to it (`spec.ko.md`, `i18n.ko` in `registry-item.json`, `$extensions.pottery.i18n.ko` on tokens).
- **Components.** Built-in text defaults to English and is overridable with a `labels` prop; story sample text uses `sample({ en, ko })`. A component's own affordance icons are inline SVG; content icons come from `lucide-react`. Expose class conflicts as props rather than asking for override classes.
- **Maturity.** New components start at `experimental`. Promotion follows the gates in [`design-system/MATURITY.md`](design-system/MATURITY.md).
- **Skills.** A skill in `skills/<name>/` is knowledge (`## Rules`) or a procedure (`## Inputs`, `## Steps`, `## Done when`), opens with one judgment line as a quote, and ends with `## Before you finish`: a table of what to look for in the code and how to fix it. Rules have ids (`P1`, `B2`) and live in one skill; another skill names it instead of restating the rule. `SKILL.ko.md` mirrors the sections, rule ids and table rows. `pnpm test` checks all of this, and that every command, flag, Drift rule and skill a skill names exists. A change meant to make agents do better is measured with `skills/evals`.
- **Skill handoffs.** [`pottery-flow`](skills/pottery-flow/SKILL.md) owns the order of shape, variants, build, states and independent review. Put each step's decisions in its own skill. Route open design choices to `pottery-variants` and missing parts to `pottery-extend`. The flow records approvals and reasons to skip a step in `.pottery/work/<task>/flow.md` so another session can resume.
- **Rendering checks.** `pottery verify` needs Playwright's Chromium (`pnpm exec playwright install chromium`). Its browser test (`pnpm test:slow`) runs where Chromium is installed and is skipped in CI.
- **Shared UI.** Mark representative tight layouts with `tags: ["reflow"]` to combine 360px touch, Korean and 200% text in one extra run. Include the open popup or a long value. Inspect line breaks, the last character, and the reachability of actions. Check 24px targets, keyboard focus, selection during hover and directional controls in RTL. A passing overflow check alone cannot prove these.
- **Commits.** One topic per commit, an imperative subject line, and a body that says why.

## Releases

Maintainers release by bumping the shared version in the four package manifests, adding a `CHANGELOG.md` entry, and pushing a `v<version>` tag; the Release workflow builds, tests and publishes to npm.

The workflow publishes with [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers), so there is no npm token. Each of `@ptry/cli`, `@ptry/core`, `@ptry/dashboard` and `@ptry/design-system` needs a trusted publisher on npmjs.com (package → Settings → Trusted publishing):

- Publisher: GitHub Actions; organization `Aitopeople`, repository `Pottery`, workflow `release.yml`, no environment.
- Allowed actions: tick **npm publish** (new publishers allow only `npm stage publish` by default).

A new trusted publisher expires unless it is used within 2 days, so add them shortly before the first release that uses them. Once that release succeeds, set each package's Publishing access to "Require two-factor authentication and disallow tokens".

0.1.0 was published by hand, because a trusted publisher can only be added to a package that already exists on npm.
