# @ptry/cli

Use `pottery` to adopt a design system, find a capability, copy source you own and review changes in a local dashboard. See the [project setup](https://github.com/Aitopeople/Pottery#quick-start) for React, Tailwind CSS and the `@/` alias.

## Start in an app

```sh
pnpm add -D @ptry/cli @ptry/design-system
pnpm pottery init --package @ptry/design-system --components button --examples
pnpm add @base-ui/react lucide-react
```

Import `src/styles/global.css` in your app. The last command installs the dependencies for this selection. For other components follow the list printed by the CLI. Omit `--examples` for the implementation alone. Use `pnpm pottery dev` to start the local dashboard.

## Find and compose behavior

```sh
pnpm pottery find --kind component "chart legend" --json
pnpm pottery find --kind component "검색어 지우기" --lang ko --json
pnpm pottery find --value 16px --json
pnpm pottery info chart --api --json
pnpm pottery info chart --brief --spec --lang ko --json
```

For the first query, a matching entry in `hits` includes these fields.

```json
{
  "kind": "component",
  "id": "chart",
  "capability": "chart.legend",
  "write": "import { ChartLegend } from \"@/components/ui/chart-legend\""
}
```

- Use `id` for component lookup. Use the optional `capability` to open a behavior and `write` for the import or token utility. Check alternatives when a result is ambiguous.
- Use `info <name> --api --json` for exports, props, features and installed features. Use `--brief --spec` for the contract, related `guidance` and specification. Foundations and Patterns help choose capabilities. Examples are optional compositions.
- Use `info --json` for project settings, components, token names and Drift rules. Add `--values` when you need token values. Check `--help` against the installed CLI before scripting.
- The CLI uses `--lang en` or `--lang ko`, then `POTTERY_LANG`, then the system language. Check `spec.locale` for the actual specification language.

## Preview installation

```sh
pnpm pottery add table --with sorting,selection --dry-run --json
pnpm pottery add filter-bar --with only:search --dry-run --json
pnpm pottery add button --examples --dry-run --json
```

Review `checks` for affected files and local changes. To apply a reviewed selection, repeat it without `--dry-run` and pass `--expect <revision>` with the returned revision. Install required packages separately. Select features for one component at a time. Keep `--with`, `--examples` and `--as` in separate commands. The standalone search above exposes `SearchField`. Use `pottery recovery --json` to inspect recovery records before making a restoration decision.

## Choose the scope of a check

| Command | Purpose |
| --- | --- |
| `pottery check` | Inspect source with Drift. Use `--design` to include design suggestions. |
| `pottery verify --changed --plan` | Inspect targets and cost without launching a browser. |
| `pottery verify --case card.rows --plan` | Inspect the scope of one case. Remove `--plan` for a partial development check. |
| `pottery verify --changed` | Exercise affected previews. Check coverage for skipped or missing targets. |
| `pottery skills list` | Inspect bundled agent procedures. |
| `pottery tokens check` | Check a package project's saved theme without writing. |

Browser checks require Playwright and Chromium. For machine-readable verification output, use `--format json`. A shared change can select the whole project, so check the plan before launching browsers. For design-system development, use `tokens build`, `registry build` and `maturity` from your design-system directory.

[Dashboard](https://github.com/Aitopeople/Pottery/blob/main/docs/dashboard.md) · [Component contracts](https://github.com/Aitopeople/Pottery/blob/main/docs/components.md) · [Agent skills](https://github.com/Aitopeople/Pottery/tree/main/skills)
