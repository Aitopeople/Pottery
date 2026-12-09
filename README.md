<p align="center">
  <img src="docs/assets/hero.png?v=2" alt="pottery: block wordmark above the output of pnpm pottery dev" width="100%" />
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
  <a href="#quick-start">Quick start</a> · <a href="#development">Development</a> · <a href="#inspect-mode">Inspect mode</a> · <a href="#repository">Repository</a> · <a href="LICENSE">License</a>
</p>

---

Pottery brings your design system, product design skills, and UI code into one workflow. Give the Pottery agent a product task, use individual skills with your own agent, or pick up a single component from the CLI.

- Shape the experience around what users need to do.
- Build with your team’s tokens, components, and patterns.
- Refine the result in a local dashboard. Preview token changes, apply them to source, and find where the UI drifts from your system.

## What's in the dashboard

| Screen | What it does |
| --- | --- |
| **Theme** | Edit color, spacing, layout and radius tokens with a live preview, then apply them to `tokens/overrides.json` and rebuild `tokens.css`. |
| **Components** | Preview every component and story on desktop widths or real devices (phones, foldables, tablets). Turn on **Pick element** to pick a usage and edit its props. |
| **Pages** | Render your app's own page files and edit them the same way. |
| **Drift** | Find arbitrary values and off-system patterns, with the token to use instead. `pottery check` gives the same verdict in CI. |
| **Project** | Browse the project's files as a folder tree. |
| **Changes** | See what the dashboard wrote and your uncommitted git changes, with diffs and revert. |

The dashboard and CLI speak English and Korean. The dashboard follows the browser language and has a switch on the rail; the CLI takes `--lang en|ko`, then `POTTERY_LANG`, then the system language.

Previews follow the dashboard language too. Stories and example pages write their sample text with `sample()` from `@/lib/sample`, which comes with the `utils` item along with `@/lib/format` (money, large numbers, dates, ranges, counts and Korean particles, in Korean and English):

```tsx
import { sample } from "@/lib/sample";

export default { component: Button, args: { children: sample({ en: "Save", ko: "저장" }) } };
```

Pottery's preview sets the language before any story loads and reloads when you switch it. Outside the preview (Storybook, your app) `sample()` returns English; set `globalThis.__POTTERY_LOCALE__ = "ko"` first, for example in `.storybook/preview.ts`, to see Korean.

## Repository

| Path | What it is |
| --- | --- |
| `packages/core` | Token generator, Drift engine, registry build and install. The dashboard, CLI and (later) lint plugins all call it, so every entry point gives the same verdict. |
| `packages/cli` | `pottery init`, `add`, `check`, `info`, `find`, `verify`, `skills`, `tokens build`, `registry build`, `maturity`, `dev` |
| `packages/dashboard` | Local dashboard on 127.0.0.1: token editing and Apply, component preview, Drift, project explorer |
| `design-system` | The default set: token sources, 87 components (Base UI), Drift rules, device matrix. Teams start their own design system from it. Component maturity levels and promotion gates are in [`design-system/MATURITY.md`](design-system/MATURITY.md). |
| `skills` | Agent skills that ship with the CLI, with Korean copies for people, and `evals` for measuring them |
| `examples/order-table` | First validation case: an order operations table in Vite + React + Tailwind v4 |

### Icons

Two kinds of icons, handled differently:

- **A component's own affordances** (checkbox check, select and accordion chevrons, spinner) are inline SVG in the component source. Installing a component never pulls in an icon package, and Base UI parts take children, so a team can swap any of them.
- **Content icons** (in stories, examples, buttons, empty states) come from one icon set chosen by the design system. The default design system uses [Lucide](https://lucide.dev) (`lucide-react`). A component whose files import it lists `lucide-react` in its `registry-item.json` dependencies, and `pottery add` prints the `pnpm add` line.

The dashboard's own UI also uses Lucide; it is bundled into the dashboard, so product projects do not install it for that.

### Built-in text

Components ship their own text (Previous/Next, Copy, Close, empty states, screen-reader labels) in English. Content props keep their names (`placeholder`, `emptyText`, `empty`, `label`); other built-in text goes in a `labels` prop where you pass only the entries to change:

```tsx
<Pagination page={page} pageCount={12} onPageChange={setPage} labels={{ previous: "이전", next: "다음" }} />
```

A product in one language can instead change the defaults in its installed copy: `pottery add` never overwrites a file the team edited, and keeps the untouched copy in `.pottery/base/` to diff against. Stories pass Korean with `sample({ en: undefined, ko: { … } })`, so English keeps the defaults.

### Overriding classes

`cn` joins class strings; it does not merge them. When `className` repeats a property a component already sets (`p-0` on a padded dialog, `text-right` on a left-aligned table head), Tailwind's stylesheet order decides which wins, not the order you wrote. So components expose those choices as props instead: `align` on TableHead and TableCell, `fit` on PopoverContent, `flush` on DialogContent, `shape` on Skeleton, `headingLevel` on headings. Use `className` for what the component leaves open (width, margin, layout around it). The design system's tests render every story and fail on an element that carries two classes for the same property.

### Usage rules

Besides values, Drift checks how product code uses the design system's components. A component counts as the design system's when it is imported from the configured components alias or folder (`@/components/ui/<name>`); raw elements and the project's own components are not checked by these rules. Change a rule's level in `drift-rules.ts`.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `layout-only-classname` | warn | A `className` class that changes a component's look: text and background colour, border, radius, shadow, typography (size, weight, leading, tracking, font, alignment), padding, opacity, outline and ring, transitions and animation. `<Button className="rounded-full">` | Placement: margin, width and height (`w-*`, `h-*`, `size-*`, min and max), position and inset, `z-*`, flex and grid item properties (`flex-1`, `grow`, `shrink-0`, `basis-*`, `self-*`, `justify-self-*`, `order-*`, `col-*`, `row-*`), display, visibility, `sr-only`, and classes Drift does not know. Also the groups an export lists in `meta.classNameAccepts` of its `registry-item.json` (Box takes background, border, radius, shadow and text style; ScrollArea and MessageScroller a frame; Center and AspectRatio anything), and anything on a bare primitive part such as `PopoverTrigger`, which has no look of its own. With `render={<Button />}` the rendered component decides. |
| `no-reach-in-selectors` | warn | A variant on a component's `className` that styles its inside: `*:`, `**:`, or an arbitrary variant with a combinator after `&` (`[&_svg]:size-sm`, `[&>*]:p-0`). Its props and variants own its internals. | State and ancestor variants (`[&:hover]:`, `[.dark_&]:`), named variants (`has-[…]:`, `group-hover:`, `data-[…]:`), and bare primitive parts, which have no internals of their own. Raw elements and project components are not checked. |
| `icon-button-label` | error | A Button, Toggle, ToggleGroupItem or raw `<button>` whose only content is an icon (a component named `…Icon`, one imported from `lucide-react` or another icon package, or an `<svg>` without `<title>`) and that has no non-empty `aria-label`, `aria-labelledby` or `title`. With `render={<Button />}` the trigger and the Button are one button. | Text or `sr-only` text next to the icon, an icon that carries its own label, and anything Drift cannot see: a spread, an expression child (`{icon}`), an empty button, `aria-hidden`. |
| `complete-composition` | warn | A composable component used without a part it requires, listed in `meta.composition` of its `registry-item.json`: DialogContent, AlertDialogContent, SheetContent and DrawerContent without their Title, which gives the dialog its accessible name. | The part anywhere in the subtree (wrappers and conditional branches included), `aria-label` or `aria-labelledby` on the element in its place, and anything Drift cannot see into: a spread on the element, an expression child (`{children}`, `{renderHeader()}`, `.map(…)`) or a project component in its structure. |
| `no-theme-overrides` | warn | A colour set for dark mode only, on any element: `dark:bg-surface-muted`, `dark:text-[#fff]`, `[[data-color-scheme=dark]_&]:fill-primary`. Tokens already switch between light and dark with `light-dark()`, so a dark-only colour forks the theme at one call site. | Non-colour utilities under `dark:` (`dark:hidden`, `dark:border-2`, `dark:shadow-lg`), and files in the components folder, where the design system defines its own colours. |

### Copy rules

The design system's voice lives in `copy.json` next to its tokens: the Korean speech level (해요체 by default) and spelling choices, and `terms`, words its products do not use with what to write instead. A product adds `copy` to `pottery.config.ts` to change the settings or add terms. These rules read what a person reads: JSX text, text attributes (`aria-label`, `title`, `placeholder`, `alt`, `label`, …), `labels={{ … }}` and the strings in `sample({ … })`. Stories are outside Drift's default scope.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `copy-terms` | warn | A term from `copy.json` (`하실 수`, `오류가 발생했습니다`, `click here`, `successfully`, …), with what to write instead and why. A Korean sentence that ends in the other speech level: `없습니다` in a 해요체 design system. | Code strings (class names, ids, `data-*`), and 합니다체 when `ko.formalForWarnings` is on. |
| `hardcoded-josa` | warn | A particle whose form depends on the word before it, glued to an inserted value: `` `${name}을` ``, `{item}를`. Use `josa(value, "을/를")` from `@/lib/format`. | Words that only start like a particle (`${n}이번`, `${n}가지`), and particles that never change (의, 도, 만). |
| `locale-free-format` | warn | `toLocaleString()`, `toLocaleDateString()` and `toLocaleTimeString()` without a locale; money written by hand after a value (`` `${n}원` ``, `{n}원`); a date put together from `getMonth()`, `getDate()` and the like. Use `@/lib/format`. | A locale passed explicitly, and words that start with 원 (`원짜리`). |

### Unfinished-page rules

Signs of a page nobody finished writing, which generated screens show most often. The text rules read the same text as the copy rules, plus string children (`{"…"}`), and run without `copy.json`.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `filler-copy` | warn | Filler text: lorem ipsum, a generic label with a number as the whole text or its start (`Item 1`, `Feature one:`, `항목 1`, `기능 하나`), a lone `Test` or `테스트`, and `placeholder text`, `sample content`, `예시 텍스트`, `더미 콘텐츠` and the like. Write the real words, or realistic text in `sample({ en, ko })`. | The same words inside real copy (`Step 1 of 3`, `Add item 2 to the cart`, `Test connection`, `내용이 없어요`), code strings, and code values in sample data (`id`, `status`, `href`, …). |
| `emoji-icon` | warn | An emoji standing in for an icon in a heading (`h1`–`h6`, `Heading`, a design-system `…Title`, `PageShell`'s `title`), a button (`<button>`, Button, Toggle, ToggleGroupItem) or a menu item (`…MenuItem`, `MenubarItem`, `CommandItem`, `role="menuitem"`): `<h2>🚀 Launch</h2>`. Screen readers read its name and it looks different on every platform; use a `lucide-react` icon with `aria-hidden`. | Emoji in running text and badges, and text symbols that are not emoji by default (`©`, `→`, `✓`). |
| `invented-metric` | warn | A number written into copy as a boast: a multiplier or a percentage followed by a claim (`10× faster`, `3x more features`, `99.9% uptime`, `40% fewer tickets`, `95% of customers`, `3배 빠른`, `30% 단축`, `만족도 98%`). | A number inserted from data (`{ratio}× faster`, `` `${pct}% uptime` ``, `@/lib/format` output), and a multiplier or percentage that claims nothing (`2×` playback, `1920x1080`, `40% done`, `50% off`, `업로드 40% 완료`). |
| `formatted-number-prop` | warn | A string passed as `value` or `previous` to `Stat` (`@/components/ui/stat`): a literal (`value="₩48,200,000"`), a template, a `format…()` call, `String()`, `toFixed()` or `toLocaleString()`. The message gives the raw number and the `format` to pass when it can read them back (`value={48200000}` with `format="currency"`). | A number, `null`, and a variable or expression Drift cannot tell is a string. A component named `Stat` from anywhere else. |

### How Drift picks a replacement

Drift suggests a token only from something the design system declares or a value that clearly matches; otherwise it reports the finding without a suggestion. The dashboard applies a suggestion only when you press it.

| Finding | Candidates | Recommended |
| --- | --- | --- |
| Arbitrary or hard-coded value (`p-[13px]`, `padding: 13px`) | Tokens with today's value, the value before the last token change, or the closest one | The token the component's `spec.md` names for that spot |
| Duration or easing (`duration-300`, `transition: opacity 350ms`, `ease-[cubic-bezier(…)]`) | Durations as above, compared in ms; an easing only when its `cubic-bezier()` numbers are equal | The spec's token |
| Deprecated token | Its declared `replacement` only | That replacement |
| Unknown variable (`p-(--gap)`) | Tokens whose variable is a near miss (`--spacing-mdd`), and the spec's token | The spec's token |
| Primitive (`var(--palette-neutral-90)`) | Up to three semantic tokens that point at that primitive, and the spec's token | The spec's token; Drift never picks one of several on its own |

A design system declares a deprecated token's replacement in its definition:

```json
"old-gap": {
  "$type": "dimension",
  "$value": "{space.4}",
  "$deprecated": "Use spacing.md",
  "$extensions": { "pottery": { "replacement": "spacing.md", "removeIn": "0.3.0" } }
}
```

## Quick start

In a Vite + React 19 + Tailwind CSS v4 project with an `@/` alias for `src` (in both `tsconfig` paths and Vite), on Node 22.18+:

```bash
pnpm add -D @ptry/cli @ptry/design-system
pnpm pottery init --package @ptry/design-system --components button,table
```

`init` writes `pottery.config.ts`, imports the design system's tokens in `src/styles/global.css`, copies the components into `src/components/ui`, installs the agent skills into `.claude/skills`, and prints the packages the components need (for example `pnpm add @base-ui/react`). Then:

```bash
pnpm pottery check   # Drift: hardcoded values and off-system classes, exit 1 on errors
pnpm pottery dev     # dashboard at http://127.0.0.1:4100
pnpm pottery add dialog select   # more components later
pnpm pottery info    # versions, components, token names and Drift rules (--json for agents)
pnpm pottery find date picker   # look up a component or token; --value 16px maps a design value to a token
pnpm pottery verify --changed   # render changed stories and pages under the device matrix (needs Playwright)
pnpm pottery skills   # the agent skills: list, add, update
```

With npm, use `npx pottery …` instead of `pnpm pottery …`. Add `--lang ko` (or set `POTTERY_LANG=ko`) for Korean output.

To make your own design system, copy [`design-system`](design-system) into its own repository, change its tokens and components, and point `system.source` (a path) or `system.package` (a package name) in `pottery.config.ts` at it.

## Agent skills

Pottery gives your coding agent the habits of a product design engineer, grounded in your design system instead of general taste. The skills ship with the CLI, so they always match the commands they call.

| Skill | Kind | What it does |
| --- | --- | --- |
| `pottery` | knowledge | Reads `pottery info` once per session, looks a component or token up before writing one, keeps `className` to placement, and ends with the project's checks |
| `pottery-a11y` | knowledge | The accessibility floor, and which check proves each part: Drift, the token build, `pottery verify`, or a person |
| `pottery-motion` | knowledge | Whether something should move at all, then the motion tokens and Base UI's starting and ending styles, checked slowed down and with reduced motion |
| `pottery-copy` | knowledge | How every string is worded in Korean and English, in the design system's voice (`copy.json`); values through `@/lib/format` and `josa()` |
| `pottery-shape` | procedure | A request → a brief in words (the job, a fixed time budget, a breadboard, the states, what is not being done); stops for your approval |
| `pottery-build` | procedure | Approved brief, Figma frame, image or description → a screen from registry components; every design value maps to a token or becomes a question |
| `pottery-states` | procedure | Every state off the normal path as its own story with realistic worst-case data, checked with `pottery verify` |
| `pottery-review` | procedure | Drift, the floor, a copy pass, then the rendered screens; fixes the cheapest way first and reports Fixed, Blocking, Recommended and Not verified |

Knowledge skills load when the agent's task matches them; procedure skills are the steps you or an agent call. Each rule lives in one skill, and each skill ends with a "Before you finish" table of what to search the code for. `pottery init` installs them; `pottery skills update` updates them and leaves files you edited alone. With another agent, `pottery skills add --dir <its skills folder>` or `npx skills add Aitopeople/Pottery`.

`pottery verify` is how the skills look at their own work: it renders stories and pages in Chromium at the widths, color schemes, contrast and text sizes in the design system's `devices.ts`, in Korean, pseudo-translated (`lang:pseudo`: English accented and padded to the length a translation of the Korean may reach) and with reduced motion, and reports axe violations (contrast included), runtime errors, sideways overflow and text cut off in its box, with a screenshot for each. Install Playwright in the project first:

```bash
pnpm add -D playwright
pnpm exec playwright install chromium
```

A state that appears only after a click (a confirm step, a menu, a failed action) is checked through a `flow` on its story: the steps that lead there, each finding its target by role and accessible name or by label. Verify plays them with real input (a tap under touch) in every condition, then checks where they lead; a step it cannot do, such as a button with no name in Korean or one pushed off screen at 360px, is reported.

```tsx
export const RowActions = {
  flow: () => [
    { click: { role: "button", name: sample({ en: "Actions for ORD-1207-0001", ko: "ORD-1207-0001 작업" }) } },
    { waitFor: { role: "menuitem", name: sample({ en: "Cancel order", ko: "주문 취소" }) } },
  ],
};
```

Steps are `click`, `fill` (`label`, `value`), `select` (`label`, `option`), `press` (a key) and `waitFor`. The dashboard shows the story where it starts.

Variants and extending the design system come next, then a Pottery agent that runs shape → build → states → review with you deciding at the brief, the variant and the final review.

## Development

Requires Node 22.18+ (for native TypeScript config loading) and pnpm 12.

```bash
pnpm install
pnpm build
pnpm test
```

Build the default design system, then open the dashboard on the example:

```bash
cd design-system && node ../packages/cli/dist/index.js tokens build && node ../packages/cli/dist/index.js registry build
cd ../examples/order-table && pnpm pottery dev
```

The dashboard runs at http://127.0.0.1:4100 and the component preview at http://127.0.0.1:4101.

Check components against the experimental → beta gates in [`design-system/MATURITY.md`](design-system/MATURITY.md). It exits 1 only when a component marked beta or stable fails, so CI runs it:

```bash
cd design-system && node ../packages/cli/dist/index.js maturity        # or: maturity button select --all
```

`pnpm test` includes the design system's component tests: axe on every story in light and dark, and a keyboard test per interactive component (`design-system/components/<name>/<name>.test.tsx`).

### First validation case

1. In **테마 편집**, change `spacing.md` from 16px to 20px. Only the preview changes.
2. Apply. `tokens/overrides.json` gets the edit, `dist/tokens.css` is rebuilt, and the order table's cells, padded with `spacing.md` through `component.table-cell.padding`, become 20px.
3. In **Drift**, the cell using `p-[16px]` shows up twice: as an arbitrary value, and as `layout-only-classname`, because TableCell pads itself and a padding class fights its own. The recommendation is to delete the class: Table's `spec.md` names `spacing.md` for cell padding, which the cell already applies, so the cell goes from 16px to 20px with the rest. `p-md` is still offered (its previous value matched), but it would keep the warning.
4. Apply the recommendation; the recheck clears both findings.
5. `pnpm pottery check` gives the same result and exits 0.

### Inspect mode

On the **컴포넌트** screen, turn on **요소 선택** and click any design-system component in the preview (Pages/Order Table is the useful one). The editor panel then shows that usage:

- Props come from the component's TypeScript types: `keyof typeof sizes` and string unions become choices, and the defaults come from the parameter destructuring.
- Changes show in the preview right away and leave files alone. **소스에 저장** rewrites only the attributes you changed on that JSX element, or the story's `args` for a story without `render`. **되돌리기** undoes the last save.
- Values computed in code (`disabled={selected.length === 0}`) are shown but not editable. An element drawn from a loop says how many instances one edit changes.
- Drift findings on the element's opening tag are listed with the recommended replacement.

Pages work too, no story needed. Exported components in `src/pages`, `src/app/**/page.tsx`, `src/routes`, `src/views` and `src/screens` appear on the **페이지** screen, where **요소 선택** works the same way, and `pottery verify` renders them. Only components that need no props count as pages: a dialog or a row that takes required props (by its type in the same file) is a part of a page, so give it a story instead. Pages render without props, wrapped in the decorators from `.pottery/preview.tsx`, which is where a router or providers go. Change the locations with `preview.pages` in `pottery.config.ts`. Server components (async Next.js pages) do not render in the preview.

How it works: the preview server tags every usage of a component from the components dir with `data-pottery-src="file:line:col"`. It does this only in the preview build, never in your app's own dev server or build. A DevTools hook captures React's dev-mode renderer, which provides `overrideProps` for live edits. Component implementations are never edited from here. Change those in the design system.

## License

MIT
