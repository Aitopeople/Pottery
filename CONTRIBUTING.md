# Contributing

Thanks for helping. Pottery is early: issues that describe a real design-system workflow are as useful as code.

## Setup

Node 22.18+ and pnpm 10.

```bash
pnpm install
pnpm build
pnpm test
```

To work on the dashboard against the example project:

```bash
cd design-system && node ../packages/cli/dist/index.js tokens build && node ../packages/cli/dist/index.js registry build
cd ../examples/order-table && pnpm pottery dev
```

## Before you open a pull request

CI runs these on Ubuntu and Windows with Node 22.18 and 26; run them locally first:

```bash
pnpm build
cd design-system && node ../packages/cli/dist/index.js tokens build && node ../packages/cli/dist/index.js registry build && cd ..
git diff --exit-code -- design-system/tokens design-system/registry   # generated files are committed
cd design-system && node ../packages/cli/dist/index.js maturity && cd ..
pnpm typecheck
pnpm test
```

## Conventions

- **Two languages.** Every user-facing string needs English and Korean: core messages in `packages/core/src/i18n`, CLI in `packages/cli/src/messages.ts`, dashboard server in `packages/dashboard/server/messages.ts`, dashboard UI in `packages/dashboard/app/messages/*.ts`. The `ko` catalogs are typed against `en`, so a missing key fails the typecheck. Design-system content keeps English as the base text with Korean next to it (`spec.ko.md`, `i18n.ko` in `registry-item.json`, `$extensions.pottery.i18n.ko` on tokens).
- **Components.** Built-in text defaults to English and is overridable with a `labels` prop; story sample text uses `sample({ en, ko })`. A component's own affordance icons are inline SVG; content icons come from `lucide-react`. Expose class conflicts as props rather than asking for override classes.
- **Maturity.** New components start at `experimental`. Promotion follows the gates in [`design-system/MATURITY.md`](design-system/MATURITY.md).
- **Commits.** One topic per commit, an imperative subject line, and a body that says why.

## Releases

Maintainers release by bumping the shared version in the four package manifests, adding a `CHANGELOG.md` entry, and pushing a `v<version>` tag; the Release workflow builds, tests and publishes to npm.
