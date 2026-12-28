<p align="center">
  <img src="docs/assets/hero.webp" alt="Pottery wordmark above the theme editor that pnpm pottery dev opens" width="100%" />
</p>

<h1 align="center">Pottery</h1>

<p align="center">
  Your design system is the clay. Shape it into working UI.
</p>

<p align="center">
  <b>Early development</b> · Built on <a href="https://react.dev">React 19</a>, <a href="https://base-ui.com">Base UI</a> and <a href="https://tailwindcss.com">Tailwind CSS v4</a>
</p>

<p align="center">
  <img alt="status: alpha" src="https://img.shields.io/badge/status-alpha-b9532c" />
  <img alt="license: MIT" src="https://img.shields.io/badge/license-MIT-2e6eec" />
  <img alt="node 22.18+" src="https://img.shields.io/badge/node-22.18%2B-198749" />
  <img alt="pnpm 12" src="https://img.shields.io/badge/pnpm-12-f69220" />
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> · <a href="#what-you-can-do">What you can do</a> · <a href="#commands">Commands</a> · <a href="#docs">Docs</a> · <a href="#development">Development</a> · <a href="LICENSE">License</a> · <a href="README.ko.md">한국어</a>
</p>

---

Pottery keeps a design system, the UI built from it and the checks between them in one workflow:

- **A design system to start from** includes tokens and 100 UI components, copied into your project as source you own. Use it as it is or make it your own.
- **A CLI** that finds components by role, installs components, looks up tokens, and checks both the code (Drift) and the rendered screens (`verify`).
- **A local dashboard** to edit tokens with a live preview, edit props on a page, and see where the code drifts from the system.
- **Agent skills** that make a coding agent work the same way: look things up before writing them, use tokens, check its own screens.

## Quick start

You need Node 22.18 or later and pnpm (npm works too).

**1. A Vite + React + Tailwind CSS v4 project.** Skip this if you have one.

```bash
pnpm create vite@latest my-app --template react-ts
cd my-app
pnpm install
pnpm add tailwindcss @tailwindcss/vite
```

The components import each other from `@/`, so point `@` at `src` and add Tailwind's plugin in `vite.config.ts`:

```ts
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
```

and in `tsconfig.app.json`, under `compilerOptions`:

```json
"paths": { "@/*": ["./src/*"] }
```

**2. Install Pottery and adopt the default design system.**

```bash
pnpm add -D @ptry/cli @ptry/design-system
pnpm pottery init --package @ptry/design-system --components button,table --examples
pnpm add @base-ui/react
```

`init` writes `pottery.config.ts` and `src/styles/global.css` (Tailwind plus the design system's tokens), copies the components into `src/components/ui` with their stories, records them in `pottery.lock`, and installs the agent skills into `.claude/skills`. It ends by printing the packages the components need: here `@base-ui/react`, the last line above.

In a Next.js project `init` also sets `rsc: true` in `pottery.config.ts`, so an installed component that needs the browser starts with `"use client"` and a server page can render it. Create the app with a `src` folder and point `@/*` at `./src/*`; `init` stops and says what to change when it points elsewhere. Import `src/styles/global.css` in `src/app/layout.tsx` in place of the template's stylesheet. In a project configured earlier, add `rsc: true` yourself and review `pnpm pottery add <name> --dry-run` for the components you have.

**3. Use the design system's styles.** In `src/main.tsx`, import the new stylesheet instead of the template's:

```diff
-import './index.css'
+import './styles/global.css'
```

**4. Use a component.**

```tsx
// src/App.tsx
import { Button } from "@/components/ui/button";

export default function App() {
  return <Button>Save</Button>;
}
```

`pnpm dev` shows your app. `pnpm pottery dev` opens the dashboard at http://127.0.0.1:4100, where the components and their stories render.

With npm, write `npx pottery …` for `pnpm pottery …`. Add `--lang ko`, or set `POTTERY_LANG=ko`, for Korean output.

pnpm 12 installs a version only once it has been public for a day. On the day of a Pottery release, `pnpm add` gets the version before it; the next day gets the new one.

## What you can do

### Start from the component role

Run `pnpm pottery find --kind component "data table"`, then `pnpm pottery info data-table --json --brief --spec` for capabilities and caller decisions. The product chooses the fields, order and disclosure content.

### Find the right component or token

```bash
pnpm pottery find date picker     # components, tokens and shader chunks by words, English or Korean
pnpm pottery find --value 16px    # the token for a design value, exact matches first
pnpm pottery info                 # versions, installed components, every token name, Drift rules
```

Each hit says what to write (`import { DatePicker } from "@/components/ui/date-picker"`, `p-md`) and whether it is installed. When two hits are close, `find` says so instead of picking one. `info --json` is the shape agents read.

### Check the code

```bash
pnpm pottery check
```

Run `pottery check` for issues such as an icon button without an accessible name. Errors exit 1. Set `drift.rules` with a reason to enforce a stricter product policy.

Use local colors, spacing and component styles as needed. Review them later in **Drift**, where repeated values across files are candidates for shared tokens. Open **All style uses** to see kept and new uses together. **Keep local** leaves a choice visible and excludes it from bulk swaps. Matching route labels can overlap. Run `pottery check --design` for the full [audit](docs/drift.md) or add `--observation legacy` to preview the previous path rules.

Open **Component cleanup** (`#cleanup`) to trace connected pages and review orphaned components, unused installs, duplicate implementations and similar structures. Similarity alone never triggers a merge. Preview an archive or consolidation, then confirm. **Changes** can undo it while the files still match. Check external consumers manually. Registry files and ambiguous imports are protected.

### Check the rendered screens

For a minimal Vite install, `pnpm pottery verify --case grid.review-tracks --fixture --plan` lists the registry examples and conditions. Omit `--plan` to run with your installed Vite, Tailwind plugin and React dependencies. This disposable check uses registry defaults and removes temporary files and screenshots. Verify your own pages separately. In the design system checkout, `pnpm test:cases grid` records source test history for the dashboard.

In Drift, open a repeated CSS value, choose the occurrences and name a project variable. Preview the diff before applying. The variable goes into the global stylesheet. Changes can undo the whole edit.

```bash
pnpm add -D playwright
pnpm exec playwright install chromium
pnpm pottery verify --changed
```

`verify` renders stories and pages in Chromium at the widths, colour schemes, and contrast in the design system's `devices.ts`, in Korean (pages once more with only `<html lang="ko">`, to find product text that stays English), pseudo-translated (English padded to the length a translation may reach) and with reduced motion. It reports axe violations (contrast included), runtime errors, sideways overflow and text cut off in its box, with a screenshot of each run in `.pottery/cache/verify`. `--changed` includes paired stories (with folder fallback for unmatched files), transitive consumers of local imports and re-exports, and possible callers with unresolved dynamic imports. A global stylesheet, preview setup, lockfile or project configuration change can select every story. Inspect `coverage.review` for uncertain dependencies. Name affected screens directly when an alias, external package or runtime data is outside this graph.

Preview the cost with `pnpm pottery verify --changed --plan`. For intermediate feedback add `--quick` to the actual affected check. Complete the ordinary check before review. For deterministic inputs, `--resume <key>` keeps completed evidence in `.pottery/cache/verify-runs`. Change the key with external data, dependencies or environment. See [verification stages](CONTRIBUTING.md#choosing-checks-during-development).

During ordinary and quick checks, `browserZoom:2` uses Chromium's own page zoom in a temporary profile. Install full Chromium with `pnpm exec playwright install chromium`. Layout is checked at 110%, 125%, 150% and 175% before the interaction. At 200% verify runs the example's flow, layout and axe. See `runs[].zoom` for measured widths and pixel ratios. Test access through intermediate interactions and responsive text changes by hand. A separate 320 CSS px check uses the default font. See [Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) and [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

For extra observations run `pnpm pottery verify --changed --stress`. This expands compact density checks and adds root font overrides (`textScale:2`), including Korean touch layouts at 360px, 320×640 and 360×280. With `--set full`, the last two also run in installed Firefox and WebKit. Review `runs[].observations` in Drift separately from errors and warnings. Render failures and uncaught exceptions remain errors. Copy screenshots you want to keep before the next ordinary run.

`coverage` in the JSON report separates available, selected and untested targets. Each condition records eligible and executed counts, missing browsers and missing tags. A run with no matches, including an empty tag selection, exits with a setup error. Check warnings and `notChecked` before reporting coverage. A disclosure warning needs proof that keyboard and touch can open the entire original value.

For a `fill` step with a shared group and field name, specify the field's `role` alongside `label` and `value`.

Use `density-aware` to render with the project's compact tokens. Use `data-loading` for a story that makes real fetch or XHR requests. Each such request starts 800 ms later in that run. A simulated save with only a Promise does not exercise the network.

Add a `keyboardFlow` to exercise the story without a pointer. Combine `press` and `expectFocus` steps, optionally waiting for an element with `waitFor`. See the [dialog](design-system/components/dialog/dialog.stories.tsx) and [tabs](design-system/components/tabs/tabs.stories.tsx) stories. With the default matrix, `--set full` runs each declared keyboard flow in English and Korean in Chromium and in installed Firefox and WebKit. Match the focus order of the current language, as in the [time picker](design-system/components/time-field/time-field.stories.tsx). Check the report's `notChecked` field for missing coverage.

To check the result at the focused control, add `expanded`, `checked`, `pressed` or `value` to `expectFocus`. Both `checked` and `pressed` accept `"mixed"`. A missing state attribute differs from `false`. See `MaxHeight` in [ScrollArea](design-system/components/scroll-area/scroll-area.stories.tsx). Tab into the viewport, press End and assert `scrollEdge: "bottom"`. Check `"top"` after Home. The assertion observes native scrolling without moving focus or the viewport. Use synthetic data in flows.

If a Firefox tab crashes during an accessibility check, record both the Playwright and browser versions. This repository uses Playwright 1.66.0. Run `pnpm exec playwright install chromium firefox webkit` after updating to install the matching browsers.

Stories tagged `immersive` (effects and scroll scenes) also run without a GPU, with the CPU slowed 4×, on a 2× screen and with reduced motion set by `<html data-motion="reduce">`. Verify reads the effects runtime and reports shaders that do not compile, budgets (contexts, passes, pixels, cost), a tier slower than declared, canvases that keep drawing under reduced motion, off screen or paused, a lost context that does not show the poster or come back, a blank effect, text over it below WCAG contrast, and requests to other origins. Each such story gets a filmstrip, stills over time and scroll in four conditions, in `.pottery/verify/<story>/filmstrip.png` with `filmstrip.json`.

A state that appears only after a click (a confirm step, a menu, a failed save) is checked through a `flow` on its story: the steps that lead there, each finding its target by role and accessible name or by label. Verify plays them with real input in every condition:

```tsx
export const RowActions = {
  flow: () => [
    { click: { role: "button", name: sample({ en: "Actions for ORD-1207-0001", ko: "ORD-1207-0001 작업" }) } },
    { waitFor: { role: "menuitem", name: sample({ en: "Cancel order", ko: "주문 취소" }) } },
  ],
};
```

When a narrow layout folds a target, use `{ click: { role: "button", name: "Sort", reveal: { role: "button", name: "Show all columns" } } }`. The flow opens the named disclosure only if the target is hidden. The target itself must always be reached.

Steps are `click`, `fill` (`label`, `value`), `select` (`label`, `option`), `press` (a key), `waitFor` and `scroll`: `{ scroll: { to: "bottom" } }` goes to `"top"`, `"bottom"`, `{ y }`, `{ progress }` (0–1 of the scroll range) or `{ role, name }`; `by: "wheel"` or `"keyboard"` scrolls with real input and reports a page that does not move, and `within: { role, name }` scrolls an element instead of the page.

### Edit in the dashboard

Choose **Compare light and dark modes** beside the theme switch. Both views share the story, Props and token draft. Try selecting a row or opening a menu independently in either view. See the [light and dark guidelines](design-system/DARK-MODE.md).

The [surface guide](design-system/SURFACES.md) explains when to use space, fills, a single edge or elevation. In 0.5.5, choose a Card or Item `variant` explicitly to change one surface without restyling existing screens.


`pnpm pottery find --kind component "align card footers" --json` returns the `CardGroup` import and its selection guidance in `role.when`. Whole phrases can identify a specific export. Check the specs when only part of a longer request matches.

In the 0.7.1 candidate, use `pnpm pottery info data-table --json --brief --spec` for the component role and caller decisions. To inspect changes, use the [component editor](docs/dashboard.md) to try styles and states, locate project imports and trace token definitions. See the [foundations](design-system/FOUNDATIONS.md) for surface, type and interaction guidance.


- Run `pnpm exec pottery info button --json --brief` for Button props, stories and dependencies. Replace `--brief` with `--values` to inspect allowed references and resolved values.
- In a configured project, run `pnpm exec pottery add page-shell --minimal --dry-run --json`. Review callers, blockers and checks. Use `pnpm exec pottery add page-shell --minimal --expect <revision>` with the returned revision. If it changes, review a fresh plan.
- If your app already owns `src/lib/utils.ts`, set `components.libDir` to `"src/pottery/lib"` before the first install and map `@/` to `src/`. Existing files stay where they are.
- In a trusted checkout, inspect `pnpm exec pottery recovery --json`. After reviewing file actions, use `pnpm exec pottery recovery --apply <id>` to undo a pending or last completed component install or copy. Conflicts block the entire restore. Keep `.pottery/cache/install` private and local. It contains previous file contents. Package manager operations, skills and theme edits are separate.
- New installs copy the implementation and its dependencies by default. Inspect the API with `pottery info table --api --json`. Use `pnpm exec pottery add page-shell --examples` to add them. Review merges of edited files yourself and typecheck the project.

Upgrading the packages leaves previously copied components in place. Run `pnpm pottery add card item` to refresh them. When the installer keeps an edited implementation, it also keeps that component's stories and lock entry. Compare local edits with the original in `.pottery/base` and merge the changes you need before using new variants.


A component can also be held when a kept module lacks a named export or a declared prop used by new source. Review the named file and caller. A copy made with `--as` checks its dependencies before writing. If a write fails, Pottery attempts to roll back the copy and dependencies together. `--overwrite` on a copy only applies to the destination. Typecheck dynamic calls and local re-exports in your project.

In **Components → Button → Primary → Props**, change a value and reset just that field. Fixed comparisons link to an editable story when available. Props edits stay in the preview.

Use **Pick element** to edit JSX in a page. To adjust the gap between a Stat's label and value across the project, use **Components → Stat → Tokens**. Check the related files before applying. For a single layout, first look for a prop such as `gap` on that element.

With `system.package`, the first theme edit creates `pottery/theme.json` and `pottery/theme.css` and imports the stylesheet in your global CSS. Commit all three files. Run `pnpm pottery tokens build` after editing the JSON manually or upgrading the package. With `system.source`, Apply edits the linked design system directly.

#### Page themes

A landing or campaign page can have a theme of its own. Write what it changes in `pottery/themes/summer-sale.json`:

```json
{
  "version": 1,
  "seeds": { "color": { "primary": "#7a1f5c" }, "font": { "sans": "Georgia, serif" } },
  "overrides": { "component.button.radius": "{radius.max}" }
}
```

Run `pnpm pottery tokens build` and name it on the page's root:

```tsx
<main data-page-theme="summer-sale" className="bg-surface text-fg">…</main>
```

A seed works out the colors that depend on it, hover and pressed included. The theme applies inside that element and in the menus and dialogs opened from it. The build writes `pottery/themes.css` with its import, and stops when text, a control or the focus ring has too little contrast. A tinted surface often needs a deeper brand color, so the message names the closest step of the scale that passes. Two schemes take `{ "light": "#fff7e6", "dark": "#1d1706" }`. A page that holds one scheme adds `"scheme": "light"` to the file and `data-color-scheme="light"` to the element. Breakpoints and container widths belong to the whole site.

After rebuilding the system tokens, any screen can use Tailwind's own scale, such as `text-7xl`, `py-24` and `bg-amber-400`. Names the tokens also have keep the token's value.

The page's font is `font.sans`, as above. Titles can have one of their own. Install it from npm, for example `pnpm add @fontsource-variable/hahmlet`, import it in the page's file and name it in the theme:

```tsx
import "@fontsource-variable/hahmlet";
```

```json
{
  "version": 1,
  "overrides": {
    "font.display": "\"Hahmlet Variable\", serif",
    "font-weight.title": "500",
    "tracking.display": "-0.04em"
  }
}
```

`Heading` uses these three tokens at the `display` sizes. Without them titles look like the text around them, as before. The import belongs in the page, not in the global stylesheet: a Korean font adds a lot of CSS to every screen that loads it. A package without `-variable` in its name imports only the regular weight, so import the weight you use, as in `@fontsource/gowun-batang/700.css`, or the browser draws a false bold. Fontsource carries Google Fonts as npm packages, so the page fetches nothing from another host. The Theme screen sets the same tokens for the whole product.

Commit the theme, the generated file and the import. `pnpm pottery tokens check` says when they are out of date.

If saving or undoing a theme, Props or Drift edit fails, the dashboard rolls back its own changes and preserves any intervening edits. Review files named in the error. If another dashboard changed the same project's history, stop the older server and reopen the project.

Open **Components → Data Table → AllSelected → Tokens**. Change the cell padding and compare the preview with the original. Table shares this cell style. Shared tokens affect every use in the theme. Files change only when you apply the edits.

`pnpm pottery dev` runs the dashboard on 127.0.0.1. **Theme** previews token edits and saves them to your project or linked design system when you apply them. **Components** and **Pages** render stories and pages at desktop widths or on real devices. **Pick element** edits a usage's props in the source. **Drift** shows findings and suggested fixes. **Changes** lets you inspect and revert dashboard edits. See the [dashboard guide](docs/dashboard.md).

### Give your agent the skills

The table lists the skills in this repository. `pottery init` installs the skills bundled with your CLI version into `.claude/skills`.

| Skill | Kind | What it does |
| --- | --- | --- |
| `pottery` | knowledge | Reuse shared behavior, style each screen locally and verify the result |
| `pottery-direction` | knowledge | Compose and inspect a draft directly. Structured comparison records are for formal evaluation |
| `pottery-a11y` | knowledge | The accessibility floor, and which check proves each part: Drift, the token build, `pottery verify`, or a person |
| `pottery-motion` | knowledge | Whether something should move at all, then the motion tokens and Base UI's starting and ending styles, checked slowed down and with reduced motion |
| `pottery-copy` | knowledge | How every string is worded in Korean and English, in the design system's voice (`copy.json`); values through `@/lib/format` and `josa()` |
| `pottery-immersive` | knowledge | Decides what an effect is for, stacks catalog effects, scroll scenes and pictures of the page's own, checks their cost against the page budget, and inspects the rendered filmstrip |
| `pottery-shape` | procedure | A request → a brief in words (the job, who it is for, the brand, content and references, places and actions, limits); stops for your approval |
| `pottery-variants` | procedure | When you want to choose: shows three first screens for the direction, or views that differ on one design question, with screenshots, and waits for you |
| `pottery-extend` | procedure | Documents a missing part and its uses, then asks you to choose among reusing what exists, a one-off, a product recipe or a design-system change |
| `pottery-build` | procedure | Approved brief, Figma frame, image or description → a page laid out for its content with registry components and tokens |
| `pottery-states` | procedure | Every state off the normal path as its own story with realistic worst-case data, checked with `pottery verify` |
| `pottery-review` | procedure | The design judged by what the page is for, then Drift, the floor, a copy pass and the rendered screens; fixes the cheapest way first and reports Fixed, Blocking, Recommended and Not verified |
| `pottery-flow` | procedure | Guides open design decisions, multi-step work, shared changes and consequential actions through independent review. Resumes from `.pottery/work/<task>/` |

Knowledge skills load when the agent's task matches them; procedure skills are steps you or an agent call. Check for missing or edited files with `pottery skills list --json`. Inspect `pottery skills update --dry-run --json` for files to install, skip or remove. Run `pottery skills update` to update all registered folders together. The CLI preserves local edits. If a file changes during installation, it stops and tries to undo only its own writes. For another agent, `pottery skills add --dir <its skills folder>` or `npx skills add Aitopeople/Pottery`.

For approved text or layout changes on one screen, check that screen in the affected languages and at narrow width. For a new page, resolve missing business rules before editing. Build, states and review can share results when the inputs, targets and conditions still match.

In the end-to-end flow, you approve the brief, choose a variant and respond to the final review. A concrete request can skip the brief, and a settled design can skip variants. A correction keeps the brief open until you approve it.

Pottery 0.3.0 includes `pottery-variants`, `pottery-extend` and `pottery-flow`. In the initial refund comparison, the estimated API cost with flow was 2.45× the cost without it, above the proposed 1.5× target. In the latest pair, both runs used an independent reviewer and supported custom refund reasons. One pair is too little evidence to claim savings. See the [evaluation log](skills/evals/results/ledger.md) for the runs and limitations.

## Commands

| Command | What it does |
| --- | --- |
| `pottery init` | Adopt a design system: config, `global.css`, the chosen components (`--components`), the agent skills |
| `pottery add <names>` | Install components; never overwrites a file you edited |
| `pottery add <name> --as <new-name>` | Copy one component under a new name as the start of a one-off: your own code, left out of `pottery.lock` |
| `pottery build "<idea>"` | Find components for an idea and choose your own layout |
| `pottery find <words>` | Look up components, tokens and the GLSL chunks for a custom effect by words, or a token by value (`--value 16px`) |
| `pottery info` | The project's design-system facts: versions, components, token names, Drift rules with the levels the project changed (`--json`) |
| `pottery check` | Exit 1 on errors. Add `--design` to include visual suggestions |
| `pottery verify [targets]` | Render stories and pages under the device matrix and report what breaks (`--changed`) |
| `pottery dev` | The dashboard on 127.0.0.1:4100 |
| `pottery skills [list\|add\|update]` | The agent skills that ship with the CLI |
| `pottery tokens build` | Rebuild the project theme CSS when using a package. In a design system, generate token JSON, the resolver and CSS. |
| `pottery tokens check` | Check the package project's saved theme without writing. A stale file or a failed contrast check returns a nonzero exit status. |
| `pottery registry build` | Build the components into registry files (in a design system) |
| `pottery maturity [names]` | Check components against the experimental → beta gates (in a design system) |

Every command takes `--lang en|ko` and `--help`.

## Your own design system

Copy [`design-system`](design-system) into its own repository, change its tokens and components, and point `system.source` (a path) or `system.package` (a package name) in `pottery.config.ts` at it. `pottery tokens build` and `pottery registry build` turn it into what `init` and `add` install, and `pottery maturity` checks each component against the gates in [`design-system/MATURITY.md`](design-system/MATURITY.md).

## Languages

The dashboard and CLI speak English and Korean: the dashboard follows the browser language and has a switch on the rail; the CLI takes `--lang`, then `POTTERY_LANG`, then the system language. Components ship their built-in text in English, changed through a `labels` prop, and stories write sample text in both languages with `sample({ en, ko })`, which the preview shows in its current language. [docs/components.md](docs/components.md) has the details.

## Docs

| Doc | What it covers |
| --- | --- |
| [docs/dashboard.md](docs/dashboard.md) | The dashboard's screens, Inspect mode (how props are edited in place), and a worked example |
| [docs/composition.md](docs/composition.md) | What Pottery keeps consistent, what a page decides for itself, and moving from an earlier version |
| [docs/drift.md](docs/drift.md) | Every Drift rule, what it allows, and how a replacement is picked |
| [docs/components.md](docs/components.md) | Sample text in two languages, built-in text and `labels`, why components take props instead of override classes, icons |
| [design-system/MATURITY.md](design-system/MATURITY.md) | Component maturity levels and promotion gates |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each release |

## Development

| Path | What it is |
| --- | --- |
| `packages/core` | Token generator, Drift engine, registry build and install. Every entry point calls it, so they give the same verdict |
| `packages/cli` | The `pottery` command |
| `packages/dashboard` | The local dashboard and `pottery verify`'s renderer |
| `design-system` | The default design system with token sources, 100 UI components and 3 supporting entries, Drift rules and device matrix |
| `skills` | English agent instructions and references shipped by the CLI, and `evals` for measuring them |
| `tests/consumer` | Private test consumer populated by the root build |

With Node 22.18+ and pnpm 12:

```bash
pnpm install
pnpm build
pnpm test
```

`pnpm build` generates the local registry from source. Each design-system package includes the registry for its own version. [CONTRIBUTING.md](CONTRIBUTING.md) has the full checks to run before a pull request, the conventions and how releases work.

## License

MIT
