# Changelog

All packages (`@ptry/cli`, `@ptry/core`, `@ptry/dashboard`, `@ptry/design-system`) share one version.

## Unreleased

**Agent skills**
- Pottery ships agent skills with the CLI: `pottery` (ground the work in the project's components, tokens and Drift rules), `pottery-a11y` (the accessibility floor and which check proves each part), `pottery-motion` (decide by frequency and purpose, build with the motion tokens), `pottery-build` (turn a brief, Figma frame, image or description into a screen, asking about every value that does not map to a token) and `pottery-review` (Drift, then the floor, then the rendered screens, in a fresh context). Each has a Korean copy for people.
- `pottery init` installs them into `.claude/skills` (`--no-skills` skips it, `--hook` adds a Claude Code SessionStart hook that loads `pottery info --json --brief`). `pottery skills` lists, adds and updates them like components: recorded in `pottery.lock`, with edited files left alone. They also install with `npx skills add Aitopeople/Pottery`.
- A format check for the skills runs with the tests: sections, a judgment line, a "Before you finish" table, each rule in one skill, and every command, flag, Drift rule and skill they name must exist.
- `skills/evals` has six tasks and a score script for comparing an agent's work with and without the skills.
- `pottery-copy`, `pottery-shape` and `pottery-states` join them. Copy follows the design system's voice and the writing rules that Toss's and Daangn SEED's guides share. Shape writes a brief in words and stops for approval. States gives every state off the normal path a story with realistic worst-case data. `pottery-review` adds a copy pass and splits what needs a decision into Blocking and Recommended; `pottery-a11y` and `pottery-motion` add flashing, autoplaying media, touch targets on touch-first screens and long animations.

**Copy**
- The design system's voice lives in `copy.json`: the Korean speech level (해요체 by default), spelling choices (status spacing, the range mark) and `terms`, words its products do not use with what to write instead and why. A product overrides it with `copy` in `pottery.config.ts`; `pottery info` reports it.
- New Drift rules (warn): `copy-terms` (a term from `copy.json`, or a sentence in the other speech level), `hardcoded-josa` (a particle glued to an inserted value) and `locale-free-format` (`toLocaleString()` without a locale, `${n}원`, dates built from `getMonth()`).
- The `utils` item adds `@/lib/format`: `formatMoney` ("1,234,567원"), `formatCompact` ("1.23만"), `formatDate` (long, short, "2015. 7. 16."), `formatDateTime`, `formatRelative` ("방금", "3분 전"), `formatRange`, `formatCount` ("후기 3개", "3 reviews") and `josa()`.

**Tooling**
- Only components that render without props count as pages: a component in `src/pages` (or another `preview.pages` folder) whose props are required, such as a dialog that needs an order, no longer appears on the Pages screen or as a `pottery verify` target, where it could only fail. Found by the skill evals: agents moved such dialogs out of `src/pages` to get past verify, and one that did not reported verify clean over nine failures.
- `pottery verify` renders stories and pages in a browser under the design system's device matrix (one axis at a time, plus Korean, pseudo-translated and reduced motion) and reports axe violations with contrast, runtime errors, sideways overflow, text cut off in its box and console errors, with a screenshot per run in `.pottery/cache/verify`. `lang:pseudo` pads English to the length a translation of the Korean may reach (SEED's expansion ranges), so cut-off text shows before anyone translates. Conditions it cannot run yet (keyboard input, slow network) are listed as not checked. It needs Playwright, an optional peer dependency; the CLI prints the install lines when it is missing.
- `pottery info --brief` leaves out component and command descriptions for session start (15 KB instead of 35 KB for the example), and `pottery info` reports installed skills and whether they are out of date.
- `pottery info` reports what an agent needs before it writes UI code: installed versions of React, Tailwind, Base UI, Vite and Motion, the package manager and import alias, the config, installed and available components (with maturity and edits), every token name with the utility to write, deprecated tokens, the Drift categories and their levels, and the checks to run before finishing. `--json` gives a stable shape (about 35 KB for the example), `--values` adds token values.
- `pottery find` looks up tokens and components by words in English or Korean (`pottery find 날짜 선택`), or tokens by value (`--value 16px`, `#2f6fed`, `150ms`) with exact matches first and the nearest within a tolerance marked with their distance. Each hit says what to write (a utility or an import line) and whether a component is installed; when the top two are within 10% it says the result is ambiguous instead of picking one.
- Drift suggests a replacement for deprecated tokens (their declared `replacement`), unknown variables (near-miss names and the component spec's token) and primitive variables (semantic tokens on the same primitive). Without a declared or clearly matching token it still reports the finding without a suggestion.
- A suggested replacement for a CSS declaration or a JSX `style` value is the whole `property: value`, so applying it in the dashboard no longer drops the property name.
- `pottery add` asks for a newer dependency when the installed version is below what an item needs (DatePicker needs `@base-ui/react@^1.9.0`).
- The dashboard restarts its preview server when `pottery.config.ts` changes, and shows a config that fails to load.
- Drift matches spec rules on `height`, `width` and other sizes to `h-*`, `w-*`, `size-*` and the min/max forms, and suggests `layout.*` and `container.*` tokens for arbitrary sizes.
- Drift checks motion against the new duration and easing tokens: `duration-[350ms]`, a bare `duration-300`, `ease-[cubic-bezier(…)]` and raw durations or `cubic-bezier()` in CSS `transition`, `transition-duration`, `animation-duration` and the timing functions are reported with a token to swap in (durations by value or the nearest step, easings only when equal). Motion findings are warnings by default; `severityByCategory` in `drift-rules.ts` changes that. A new `transition-all` rule (warn) flags `transition-all` and `transition: all`, which animate layout and paint properties too.
- New Drift rule `layout-only-classname` (warn): a `className` on a design-system component that restyles it (colour, border, radius, shadow, typography, padding, opacity, ring, transitions) instead of placing it (margin, size, position, flex and grid item properties). `cn` joins classes, so such a class fights the component's own. A component lists the look classes its `className` does take in `meta.classNameAccepts`; bare primitive parts such as `PopoverTrigger` take any.
- New Drift rule `no-theme-overrides` (warn): a colour set for dark mode only (`dark:bg-…`, `[[data-color-scheme=dark]_&]:text-…`) outside the components folder. Tokens already switch with `light-dark()`.
- New Drift rule `no-reach-in-selectors` (warn): `[&_svg]:`, `[&>*]:`, `*:` and `**:` variants on a design-system component's `className`, which style its internals from outside. `has-[…]:` and other named variants pass.
- New Drift rule `icon-button-label` (error): a Button, Toggle, ToggleGroupItem or `<button>` that shows only an icon and has no `aria-label`, `aria-labelledby` or `title`, so a screen reader announces it as "button". Dynamic children and spreads are skipped.
- New Drift rule `complete-composition` (warn): a composable component used without a part it requires, from `meta.composition` in the registry item. DialogContent, AlertDialogContent, SheetContent and DrawerContent require their Title (or `aria-label`/`aria-labelledby`); a subtree Drift cannot see into is skipped.
- Dashboard: faster first preview, a colour drag previews as it moves, fewer repeated requests, and the light/dark choice holds across screens.

**Default design system**
- A Table wider than its container (and so every Data Table on a narrow screen) can be scrolled from the keyboard: the scroll container takes focus only while it scrolls, shows the focus ring, and is a region named by the table's caption or `aria-label`. `pottery verify` found it at 360px (axe `scrollable-region-focusable`). A `Scrollable` story shows the state.
- New `color.primary.fg` for primary text on `primary-subtle`: the selected Pagination page, Sidebar and Tree items, primary Badge, Marker, Attachment and Trace now pass 4.5:1 contrast in light and dark. Calendar days outside the month are readable too.
- A ghost Button with `aria-current="page"` shows as the current item, and a TableHead or TableCell holding a checkbox drops its end padding, so Pagination and DataTable no longer restyle Button and Table cells through `className`.
- Dialog, AlertDialog, Sheet and Drawer declare their Title as a required part of the Content in `meta.composition` and their specs.
- Box, Center, AspectRatio, ScrollArea and MessageScroller declare in `meta.classNameAccepts` and their specs which look classes their `className` takes.
- ButtonGroup keeps the focused button's ring above its neighbours; Chart shows a focus ring; DatePicker inside a Field takes its name from FieldLabel.

## 0.1.0 — first public release

**Tooling**
- `pottery init`, `add`, `check`, `tokens build`, `registry build`, `maturity` and `dev`.
- Drift: hardcoded values, arbitrary and off-theme Tailwind classes, primitive and unknown token references, raw HTML where a component exists, files that fail to parse, and imports of experimental or deprecated components. Output as text, JSON, SARIF or GitHub annotations; baselines and `pottery-ignore` exceptions with reasons and expiry.
- Local dashboard: theme editing with live preview and Apply, component and page previews on desktop widths and real devices, inspect mode for editing props in source, Drift, project explorer, and change history with revert.
- English and Korean in the CLI, dashboard and core messages (`--lang`, `POTTERY_LANG`, browser language).
- Caching in the dashboard server: state and Drift answer in tens of milliseconds on a warm cache.

**Default design system**
- Token sources with generated primitives, semantic tokens, a DTCG resolver and `tokens.css`; density, corner shape, type scale, spacing unit, and layout gutter tokens.
- 86 Base UI + Tailwind components, each with stories, an English and Korean spec, axe checks on every story in light and dark, and keyboard tests for interactive ones. All are at **beta**; their human design reviews are pending (see `design-system/MATURITY.md`).
- Built-in component text in English, overridable with `labels`; story sample text in English and Korean.
