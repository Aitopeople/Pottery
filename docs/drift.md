# Drift rules

Run `pottery check` for actionable findings. Errors exit 1. Use the dashboard’s Design suggestions or `pottery check --design` to include local values, styling, native controls, direct WebGL and default budget advice. Explicit project rule levels still apply. The tables describe the full audit.

## Review in context

Use the [dashboard](dashboard.md#review-drift-findings) to trace a finding to its usage. A local choice can stay in the page, a repeated value can become a project token and an actual defect can be fixed at its source. [Patterns](composition.md) and examples offer possible combinations. Following one is optional.

Source findings and rendered evidence answer different questions. Use `pottery verify --changed --plan` to inspect the scope of a browser check. Keep actual browser zoom results separate from optional root text scaling and other stress observations.

## Where a value goes

A value written where it is used (`bg-[#f4d35e]`, `p-[13px]`) is Drift. A page can keep it locally. To share a decision, choose its scope.

| The value is for | Put it in |
| --- | --- |
| Every screen | The token, in `pottery/theme.json` (the dashboard's Theme screen) or the design system |
| One page or region | A page theme: `pottery/themes/<name>.json` and `data-page-theme="<name>"` on the page's root ([Page themes](../README.md#page-themes)) |
| A name only this product has | A new token in the product's `@theme` ([below](#classes-outside-the-theme)) |

Review a local override of a fixed token (`fixed-token-override`).

## What a page lays out itself

Drift keeps the values a product shares. How a page is composed is the page's own, on every kind of screen, and is not reported:

| Layout choices | Suggested for token review |
| --- | --- |
| Plain `<main>`, `<section>`, `<aside>` with grid and flex. No rule asks for `PageShell`, a header, filters or cards | Colors, font sizes, corners, shadows |
| Columns, widths, heights and ratios: `grid-cols-[2fr_1fr]`, `w-[38%]`, `min-h-svh`, `aspect-[4/5]` | |
| Position: `top-[12%]`, `left-[3rem]`, `inset-x-[8vw]` | A position your design system lists in `tokenRequired` |
| Space that is a share of the window, the container or the parent: `py-[12vh]`, `gap-[4vw]`, `px-[max(1rem,5vw)]`, also in `style` and CSS | Fixed space: `p-[13px]`, `gap-[1.3rem]`, and the fixed part of `p-[13px_5%]` |
| A look from tokens on layout parts: background, border, corners, type, padding (Stack, Flex, Grid, SimpleGrid, Wrap; on Section and Container all but padding) | The look of components that have one, such as Button and Card, also from a parent (`[&_button]:…`) |

A share says how the page divides its space, which no step of the scale can. A fixed length competes with the scale.

## Observation and path labels

Every product file in the scan can use local styles, native markup and scenes. Drift collects the same visual suggestions on every route. Installed components retain their own token contract. A utility needs a registration in the installed CSS, including defaults restored by a page theme sheet. Misspellings and missing accessible names remain visible.

Drift also observes literal design values in JSX `<style>` elements, including a direct string or template and an unambiguous module constant. Findings point to the declaration and stay separate by CSS selector. Interaction checks and explicit rule levels also apply. These findings have no automatic replacement. Dynamic or escaped sheets need manual review. Check generated CSS and variable resolution in the browser.

In the dashboard, **All style uses** groups literal values by property. A keep records a decision for that use only. A copy in a different file starts new. Changed or ambiguous matches return for review. Kept uses stay visible and out of bulk replacements. The dashboard saves hashes in `.pottery/style-review.json`. Previous exact-file decisions still work on matching revisions. Save them again to adopt stable matching. An outdated write requires a rescan. Keep is available for default visual suggestions including component styling, native controls, direct rendering and effect budgets. It excludes errors, explicit rule levels, exceptions and baselined findings. Neither keeping nor reopening an item edits the source or changes CLI policy.

`surfaces.marketing` is an optional path label. It can overlap `drift.appPaths`. To review scenes specifically on those latter paths, set `drift.rules["scene-in-app"]` with a severity and a reason. Other explicit rule levels also apply everywhere.

Compare before changing configuration or updating a baseline. Both previews are read-only.

```sh
pottery check --design --observation all
pottery check --design --observation legacy
```

Set `drift.observation` to `"legacy"` to restore the former path-specific suggestions, scene checks, and overlap diagnostic. In that mode, remove overlaps first. The default is `"all"`. Check the file and rule counts before shrinking any existing baseline.

## Classes outside the theme

The generated `tokens.css` restores unclaimed Tailwind defaults after the reset. A local size or color can use a literal (review warning) or an available utility such as `py-24` or `bg-amber-400`. Pottery tokens and explicit product theme values take priority. Drift reads the installed sheet via `styles.global`. Older reset-only sheets can still lack these utilities until rebuilt.

`off-theme-class` flags names without a matching definition. Unknown colors, spacing, sizes, radii and type names are errors. Other missing utilities and breakpoints are warnings. Project CSS, utilities and variants count when declared. After adding a name of Tailwind's to your `@theme`, run `pottery tokens build` again.

Add a token of your own in the `@theme` of the stylesheet `styles.global` names, after the Pottery import:

```css
@theme {
  --text-poster: 4rem;
  --spacing-band: 6rem;
  --breakpoint-sm: 40rem;
}
```

`text-poster`, `py-band` and `sm:` then pass in product code. Raw values such as `text-[4rem]` are still reported. Use a new
name: to change the value of a token Pottery already has, edit the theme in the dashboard (`pottery/theme.json`) or the design
system.

`max-w-3xs` to `max-w-7xl` and `max-w-prose` have Tailwind's usual widths (`max-w-md` is 28rem). In `w-`, `min-w-`, `basis-` and
the other size utilities the same names are spacing (`w-md` is 1rem), so Drift reports those that a container shares.

## Tailwind themes in existing products

By default, `off-theme-class` checks utilities against the design system's tokens. If the team keeps a
product's Tailwind v4 theme, set `tailwind.themeReset` to `false` in the design system's `drift-rules.ts`.
Point `styles.global` in the product's `pottery.config.ts` at the stylesheet that loads that theme.
Changing the rule affects analysis only. An actual `@theme { --*: initial; }` still clears the defaults.

Drift follows relative CSS imports in the project and reads the installed Tailwind theme when the
entry imports `tailwindcss` or its theme sheet. Classes are then not reported for making no CSS. For example, `@theme inline { --color-card: var(--card); }`
registers `bg-card`. Declaring `--card` on `:root` alone does not. Numeric spacing such as `gap-2`
requires the base `--spacing` or a matching named value. The same check applies to JSX and `@apply`.
System components keep the strict check. Arbitrary values, dark-only overrides and spacing names
that collide with container widths still have their own checks.

This is a static check of theme names. It does not run plugins, evaluate conditional imports or
measure the cascade. Inspect the rendered element when multiple themes or scopes affect a screen.

## Raw colors inside longer values

A raw color that is the whole value (`bg-[#8b5cf6]`, `color: #fff`) is `arbitrary-value` or `hardcoded`, a warning by
default. One inside a longer value is the same rule as a warning at most, because no single token replaces it: a stop in
a gradient, the color of a shadow or a border shorthand, a mix with `color-mix()`. Write the color as a variable
(`shadow-[0_0_20px_var(--color-primary)]`). Drift reads classes, inline styles and stylesheets, and leaves out masks,
`url(#id)`, quoted text, a variable's fallback and a color computed from data. Add a value to `css.allow` to accept it.

## Usage rules

Besides values, Drift checks how product code uses the design system's components. A component counts as the design system's when it is imported from the configured components alias or folder (`@/components/ui/<name>`); raw elements and the project's own components are not checked by these rules. A copy made with `pottery add <name> --as <new-name>` is the project's own, though it sits in that folder: its files start with `// pottery: <new-name> started as a copy of …`, and Drift checks them as product code. Change a rule's level in `drift-rules.ts`.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `layout-only-classname` | warn | A `className` class that changes a component's look: text and background colour, border, radius, shadow, typography (size, weight, leading, tracking, font, alignment), padding, opacity, outline and ring, transitions and animation. `<Button className="rounded-full">` | Placement: margin, width and height (`w-*`, `h-*`, `size-*`, min and max), position and inset, `z-*`, flex and grid item properties (`flex-1`, `grow`, `shrink-0`, `basis-*`, `self-*`, `justify-self-*`, `order-*`, `col-*`, `row-*`), display, visibility, `sr-only`, and classes Drift does not know. Also the groups an export lists in `meta.classNameAccepts` of its `registry-item.json` (Box takes background, border, radius, shadow and text style; ScrollArea and MessageScroller a frame; Center and AspectRatio anything), and anything on a bare primitive part such as `PopoverTrigger`, which has no look of its own. With `render={<Button />}` the rendered component decides. |
| `no-reach-in-selectors` | warn | A variant on a component's `className` that styles its inside: `*:`, `**:`, or an arbitrary variant with a combinator after `&` (`[&_svg]:size-sm`, `[&>*]:p-0`). Its props and variants own its internals. | State and ancestor variants (`[&:hover]:`, `[.dark_&]:`), named variants (`has-[…]:`, `group-hover:`, `data-[…]:`), and bare primitive parts, which have no internals of their own. Raw elements and project components are not checked. |
| `icon-button-label` | error | A Button, Toggle, ToggleGroupItem or raw `<button>` whose only content is an icon (a component named `…Icon`, one imported from `lucide-react` or another icon package, or an `<svg>` without `<title>`) and that has no non-empty `aria-label`, `aria-labelledby` or `title`. With `render={<Button />}` the trigger and the Button are one button. | Text or `sr-only` text next to the icon, an icon that carries its own label, and anything Drift cannot see: a spread, an expression child (`{icon}`), an empty button, `aria-hidden`. |
| `grid-span` | warn | A direct GridItem spans more columns than its Grid defines at base, md or lg. Checks numeric literals, responsive objects, inherited sizes, import aliases, React fragments and direct JSX children. | A nested element can own its own layout. Possible overflow in conditional or mapped children and ambiguous display, placement or track overrides goes to review. Inspect rendered tracks for opaque helpers and runtime CSS. |
| `complete-composition` | warn | A composable component used without a part it requires, listed in `meta.composition` of its `registry-item.json`: DialogContent, AlertDialogContent, SheetContent and DrawerContent without their Title, which gives the dialog its accessible name. | The part anywhere in the subtree (wrappers and conditional branches included), `aria-label` or `aria-labelledby` on the element in its place, and anything Drift cannot see into: a spread on the element, an expression child (`{children}`, `{renderHeader()}`, `.map(…)`) or a project component in its structure. |
| `no-theme-overrides` | warn | A colour set for dark mode only, on any element: `dark:bg-surface-muted`, `dark:text-[#fff]`, `[[data-color-scheme=dark]_&]:fill-primary`. Tokens already switch between light and dark with `light-dark()`, so a dark-only colour forks the theme at one call site. | Non-colour utilities under `dark:` (`dark:hidden`, `dark:border-2`, `dark:shadow-lg`), and files in the components folder, where the design system defines its own colours. |

## Copy rules

The design system's voice lives in `copy.json` next to its tokens: the Korean speech level (해요체 by default) and spelling choices, and `terms`, words its products do not use with what to write instead. A product adds `copy` to `pottery.config.ts` to change the settings or add terms. These rules read what a person reads: JSX text, text attributes (`aria-label`, `title`, `placeholder`, `alt`, `label`, …), `labels={{ … }}` and the strings in `sample({ … })`. Stories are outside Drift's default scope.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `copy-terms` | warn | A term from `copy.json` (`하실 수`, `오류가 발생했습니다`, `click here`, `successfully`, …), including praise that fits any product (`supercharge`, `world-class`, `혁신적`, `압도적`), with what to write instead and why. A Korean sentence that ends in the other speech level: `없습니다` in a 해요체 design system. | Code strings (class names, ids, `data-*`), and 합니다체 when `ko.formalForWarnings` is on. |
| `hardcoded-josa` | warn | A particle whose form depends on the word before it, glued to an inserted value: `` `${name}을` ``, `{item}를`. Use `josa(value, "을/를")` from `@/lib/format`. | Words that only start like a particle (`${n}이번`, `${n}가지`), and particles that never change (의, 도, 만). |
| `locale-free-format` | warn | `toLocaleString()`, `toLocaleDateString()` and `toLocaleTimeString()` without a locale; money written by hand after a value (`` `${n}원` ``, `{n}원`); a date put together from `getMonth()`, `getDate()` and the like. Use `@/lib/format`. | An explicitly localized Korean number followed by 원 stays available for design review by default. Other exclusions include calls with a locale and words starting with 원 (`원짜리`). |

## Unfinished-page rules

Signs of a page nobody finished writing, which generated screens show most often. The text rules read the same text as the copy rules, plus string children (`{"…"}`), and run without `copy.json`.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `filler-copy` | warn | Filler text: lorem ipsum, a generic label with a number as the whole text or its start (`Item 1`, `Feature one:`, `항목 1`, `기능 하나`), a lone `Test` or `테스트`, and `placeholder text`, `sample content`, `예시 텍스트`, `더미 콘텐츠` and the like. Write the real words, or realistic text in `sample({ en, ko })`. | The same words inside real copy (`Step 1 of 3`, `Add item 2 to the cart`, `Test connection`, `내용이 없어요`), code strings, and code values in sample data (`id`, `status`, `href`, …). |
| `emoji-icon` | warn | An emoji standing in for an icon in a heading (`h1`–`h6`, `Heading`, a design-system `…Title`, `PageShell`'s `title`), a button (`<button>`, Button, Toggle, ToggleGroupItem) or a menu item (`…MenuItem`, `MenubarItem`, `CommandItem`, `role="menuitem"`): `<h2>🚀 Launch</h2>`. Screen readers read its name and it looks different on every platform; use a `lucide-react` icon with `aria-hidden`. | Emoji in running text and badges, and text symbols that are not emoji by default (`©`, `→`, `✓`). |
| `invented-metric` | warn | A number written into copy as a boast: a multiplier or a percentage followed by a claim, or a large audience nobody counted (`10× faster`, `3x more features`, `99.9% uptime`, `40% fewer tickets`, `95% of customers`, `3배 빠른`, `30% 단축`, `만족도 98%`, `Trusted by 10,000+ teams`, `1만 개 팀이 선택했어요`). | A number inserted from data (`{ratio}× faster`, `` `${pct}% uptime` ``, `@/lib/format` output), and a multiplier or percentage that claims nothing (`2×` playback, `1920x1080`, `40% done`, `50% off`, `업로드 40% 완료`). Small counts and plan limits (`5+ teams`, `For 100+ users`, `3명의 사용자가 선택되었어요`). |
| `formatted-number-prop` | warn | A string passed as `value` or `previous` to `Stat` (`@/components/ui/stat`): a literal (`value="₩48,200,000"`), a template, a `format…()` call, `String()`, `toFixed()` or `toLocaleString()`. The message gives the raw number and the `format` to pass when it can read them back (`value={48200000}` with `format="currency"`). | A number, `null`, and a variable or expression Drift cannot tell is a string. A component named `Stat` from anywhere else. |

## Effects, scroll and motion rules

Set `effectBudget` on the project to tune `contexts`, `passes`, `canvasCost`, `cost`, `pixelsFine`, `pixelsCoarse` and `pixelsDetail`. Choose `tierLimits: false` to skip tier counts. The browser probe warns by default. To enforce targets in both checks set `drift.rules["effect-page-budget"]` to `{ severity: "error", reason: "Device constraints" }`. Runtime resource protection and accessibility checks remain active.

Use `effectOrigins: ["https://assets.example.org"]` for approved resource origins. Supply an exact origin without a trailing slash. Unlisted images, fonts and media produce a browser warning. Scripts and API calls still require approval. Static effect props use the same allowlist for absolute URLs.

For a different runtime budget call `configureEffectRuntime({ contexts: 3, preferredContexts: 1, pixelsFine: 3000000 })` from `@/lib/effects` before the first canvas mounts. Defaults keep one context with a peak of two. Save Data still limits pixels. Set `effectBudget` separately for verification.

How a page uses shader effects, scroll scenes and motion. The contracts they check are `design-system/effects/README.md` (budgets, token colours, asset origins) and `design-system/recipes/README.md` (native scroll, server HTML is the final state, input and fallback behavior); the reasons are in `docs/plans/몰입형 인터랙티브 계획.md` §8.

An **effect layer** is a JSX element imported from `<alias>/effects/<name>` (`@/components/ui/effects/mesh-gradient`) or made in the same file with `layer(defineEffect({ … }))`; `EffectCanvas` is the one imported under that name. Tiers come from `effect.tier` in the registry index (or `tier` in a local `defineEffect`); without them `effect-page-budget` stays quiet.

**Where they do not run.** The effects runtime and the motion base are the implementation of what these rules guard (their own WebGL context, rAF loops, pointer and scroll listeners, layout reads on resize), so no rule here runs in `src/lib/effects/`, `src/lib/motion/` or, in the design system's sources, `components/effects/{runtime,std}/`, the runtime's entry files and `components/motion-base/`. In recipes (`…/recipes/`) every rule runs except `scene-in-app`, `motion-config-reduced` and `effect-page-budget`, which judge the page that places a recipe. A catalog effect installed into the components folder is checked like any file.

`drift.appPaths` scopes the optional `scene-in-app` policy, for example `["src/editor/**"]`.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `immersive-import` | off | Outside engines are allowed. A team that wants to keep to one turns this on, and it flags an animation, scroll or 3D library: `three` (and `three/…`), `@react-three/*`, `ogl`, `gsap` (and `@gsap/*`), `lenis` (and `@studio-freight/lenis`), `shaders`, `@paper-design/*`, `lygia`, in `import`, `export … from`, `import()`, `require()` and CSS `@import`. | Type-only imports, look-alike names (`three-dots`), local files (`./three`, `@/lib/shaders`), `motion`. |
| `raw-webgl` | warn | `getContext("webgl" \| "webgl2" \| "experimental-webgl" \| "webgpu")` outside the effects runtime: such a context skips the budgets, the poster, context-loss recovery and reduced motion. Use `EffectCanvas` with a catalog effect, `defineEffect`, or the `art-stage` recipe, which hands a drawing of your own the context. | `getContext("2d")`, `"bitmaprenderer"`, a kind held in a variable, and the runtime itself. |
| `effect-color-literal` | warn | A colour literal in an effect layer's props, arrays and ramps included: `colors={["#7c3aed"]}`, `color="white"`, `ramp={[{ color: "rgb(0 0 0)", at: 0 }]}`. Effect colours are token variables, so they follow the theme. | `--color-…` and `var(--…)`, enums, bindings, numbers, and colour props on anything that is not a layer. |
| `effect-remote-asset` | error | A remote URL (`https://`, `http://`, `//`) in `EffectCanvas`'s `poster` (a string or `{ src }`) or in any prop of an effect layer (an image, a mask source). Effects fetch nothing at runtime. | Local paths, `poster="tokens"` or `"still"`, and remote images elsewhere on the page. |
| `scroll-hidden-base` | error | An element revealed on scroll and hidden by its base style: `scroll-reveal` or `[animation-timeline:…]` with `opacity-0`, `invisible`, `translate-x-*`/`translate-y-*` or `scale-0`; Motion's `initial={{ opacity: 0 }}` with `whileInView`; a CSS rule with `animation-timeline` that also sets `opacity: 0`, `visibility: hidden`, `translate` or a translating `transform`; the same in a `style` object. Without JS, or where scroll timelines are missing, it stays hidden. | Hiding inside `@keyframes`, hiding behind a variant (`data-[hidden]:opacity-0`) or in a conditional class, `translate-y-0`, and hidden elements that are not revealed on scroll. |
| `animation-timeline-order` | error | The `animation` shorthand after `animation-timeline` in one CSS rule or `style` object (it resets the timeline to `auto`), and an `animate-*` or `[animation:…]` class next to `[animation-timeline:…]` on one element, whose order Tailwind decides. | The shorthand first, then `animation-timeline` and `animation-range`; longhands; separate rules; `animate-none`. |
| `non-passive-scroll-listener` | error | `addEventListener("wheel" \| "mousewheel" \| "touchmove" \| "touchstart", …, { passive: false })`, a handler for those events that calls `preventDefault()`, and `onWheel`/`onTouchMove`/`onTouchStart` props that call it. | Passive listeners, other events (`scroll`, `keydown`, `submit`), and handlers that only read. A map or canvas editor that must zoom on ctrl+wheel takes a `pottery-ignore` comment with its reason. |
| `split-without-sr-text` | error | An element whose text is split into `aria-hidden` pieces (two or more pieces with letters or `{expressions}`, a `.map` returning `aria-hidden` elements, or an `aria-hidden` wrapper around a `.map`) with nothing left for screen readers. | An `sr-only` (or `…VisuallyHidden`) original, or a visible copy, next to the pieces or beside the element; `aria-label`/`aria-labelledby` on the element; an element hidden itself or by an ancestor (a marquee's copy); icons and separators (`/`, `·`). |
| `canvas-unlabeled` | error | A raw `<canvas>` lacking a recognized accessible pattern. | Hidden or presentational decoration, named images or applications, and named keyboard surfaces (native, region or group with `tabIndex={0}`, `aria-describedby` and `onKeyDown`). Spreads are skipped. Verify real interaction in a browser. |
| `cursor-hidden` | error | `cursor-none` (under any variant), `cursor: none` in CSS or a `style` object, and writing `document.body.style.cursor` or `document.documentElement.style.cursor`. | Other cursors, the cursor on an element, reading the body's cursor and restoring it to `""`. |
| `global-side-effect` | error | Assigning a global handler (`window.on…`, `document.on…`) and writing `document.body.style` (a property, `setProperty`, `Object.assign`). The write outlives the component and fights other components. | `addEventListener`, element styles, handlers on elements, restoring a saved value (`= prevOverflow`, `= ""`), and the cursor, which `cursor-hidden` reports. |
| `effect-hidden-by-opacity` | warn | A layer with `opacity={0}` (or `"0"`): it still draws every frame. Use `visible={false}`, which costs nothing and still works as a mask. | Partial opacity, `visible={false}`, and `opacity` on anything that is not a layer. |
| `effect-nesting` | warn | A layer with child layers at the bottom of its stack, with no `blend` other than `normal`, no `mask`, `transform` or opacity below 1: with nothing below it, the children placed before it as siblings give the same picture in a flatter tree. | A nested scope with a layer below it, a blend, a mask, a transform or opacity, and a hidden parent. |
| `effect-page-budget` | warn | From the layers in the file's `EffectCanvas`es (hidden ones left out): a cost over 6 in one canvas (T1 = 1, T2 = 3, T3 = 5), a second T2 layer in one canvas (one per viewport), or a second T3 layer in the file. | Layers whose tier is unknown, layers inside `.map()` or a `? :` branch (not counted), one T2 in each of several canvases, and what several canvases cost together: `pottery verify` checks that, for those that can be on screen at once. |
| `scene-in-app` | opt-in (legacy warn) | On configured paths, review a ScrollScene or a recipe tagged marketing for input conflicts. | Outside those paths or without a policy. |
| `scroll-style-read` | warn | `getBoundingClientRect()` or `getComputedStyle()` inside a `requestAnimationFrame` loop (a callback that schedules itself) or a scroll handler (`addEventListener("scroll", …)`, `onScroll`), including a frame scheduled from the scroll handler: a layout on every frame. | Reads on resize, in `ResizeObserver`/`IntersectionObserver`, in click handlers, and in a one-shot frame (measure after mount). |
| `motion-config-reduced` | warn | A value import from `motion` or `framer-motion` while no file in the project renders `<PotteryMotionConfig>` or `<MotionConfig reducedMotion=…>`: Motion then ignores reduced motion. Checked over every source file, since the provider usually sits in the app's root. | Type-only imports, recipes (they render under their own config), and the motion base, whose definition of `PotteryMotionConfig` does not count as rendering it. |
| `scroll-linked-motion-value` | warn | A `useTransform`/`useSpring`/`useVelocity` value derived from `useScroll` bound to a moving style key (`x`, `y`, `rotate`, `scale`, `translate…`, `skew…`, `transform`) in a component with no reduced-motion branch. | `useReducedMotion()`, `useReducedMotionPreference()` or any `reduc…` name in the component; `opacity`; a progress bar's `scaleX`/`scaleY`; values driven by the pointer. |
| `pointer-effect-ungated` | warn | `onPointerMove`/`onMouseMove` or a `pointermove`/`mousemove` listener whose handler writes a transform, a position, a CSS variable (`style.setProperty`) or a Motion value, in a file with no `pointerType` check and no `(pointer: fine)` or `(hover: hover)` query. | Any such gate in the file, and handlers that only read the pointer (a slider's value). |
| `naive-text-split` | warn | Text cut into UTF-16 units and rendered piece by piece: `.split("")`, `[...text]` or `Array.from(text)` whose result is `.map`ped to JSX, directly or through a variable. It breaks emoji, flags and combining marks; use `Intl.Segmenter`. | `Intl.Segmenter`, word splits (`.split(" ")`), splits that are not rendered, and spreads of values whose name is not text-like (`[...items]`, `Array.from(rows)`). |
| `raf-without-cleanup` | warn | A `useEffect`/`useLayoutEffect` that starts a `requestAnimationFrame` loop (a function that schedules itself) and never calls `cancelAnimationFrame`: the loop runs on after unmount. | `cancelAnimationFrame` anywhere in the effect, a cleanup that flips a flag the loop reads, and one-shot frames. |

## Changing a rule's level

A design system sets its levels in `drift-rules.ts`. A product can change one in `pottery.config.ts`, and must say why:

```ts
drift: { rules: { "raw-html": { severity: "off", reason: "Legacy admin pages move in March" } } }
```

`severity` is `off`, `warn` or `error`. A missing reason or an unknown rule name stops the check. Every report lists the changed levels with their reasons, in the terminal, JSON, GitHub, SARIF and the dashboard.

`experimental-usage` reports once per check and names every experimental item it found. The baseline and JSON still hold each import.

## How Drift picks a replacement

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
