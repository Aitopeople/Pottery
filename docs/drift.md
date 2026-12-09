# Drift rules

Drift is the gap between product code and the design system. `pottery check` reports it (exit 1 on
errors, for CI) and the dashboard's **Drift** screen shows the same findings with a fix to apply. Values
come first: colours, spacing, radius, font sizes, durations and easings written by hand instead of with a
token. The rules below check how the code uses the design system.

## Usage rules

Besides values, Drift checks how product code uses the design system's components. A component counts as the design system's when it is imported from the configured components alias or folder (`@/components/ui/<name>`); raw elements and the project's own components are not checked by these rules. Change a rule's level in `drift-rules.ts`.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `layout-only-classname` | warn | A `className` class that changes a component's look: text and background colour, border, radius, shadow, typography (size, weight, leading, tracking, font, alignment), padding, opacity, outline and ring, transitions and animation. `<Button className="rounded-full">` | Placement: margin, width and height (`w-*`, `h-*`, `size-*`, min and max), position and inset, `z-*`, flex and grid item properties (`flex-1`, `grow`, `shrink-0`, `basis-*`, `self-*`, `justify-self-*`, `order-*`, `col-*`, `row-*`), display, visibility, `sr-only`, and classes Drift does not know. Also the groups an export lists in `meta.classNameAccepts` of its `registry-item.json` (Box takes background, border, radius, shadow and text style; ScrollArea and MessageScroller a frame; Center and AspectRatio anything), and anything on a bare primitive part such as `PopoverTrigger`, which has no look of its own. With `render={<Button />}` the rendered component decides. |
| `no-reach-in-selectors` | warn | A variant on a component's `className` that styles its inside: `*:`, `**:`, or an arbitrary variant with a combinator after `&` (`[&_svg]:size-sm`, `[&>*]:p-0`). Its props and variants own its internals. | State and ancestor variants (`[&:hover]:`, `[.dark_&]:`), named variants (`has-[…]:`, `group-hover:`, `data-[…]:`), and bare primitive parts, which have no internals of their own. Raw elements and project components are not checked. |
| `icon-button-label` | error | A Button, Toggle, ToggleGroupItem or raw `<button>` whose only content is an icon (a component named `…Icon`, one imported from `lucide-react` or another icon package, or an `<svg>` without `<title>`) and that has no non-empty `aria-label`, `aria-labelledby` or `title`. With `render={<Button />}` the trigger and the Button are one button. | Text or `sr-only` text next to the icon, an icon that carries its own label, and anything Drift cannot see: a spread, an expression child (`{icon}`), an empty button, `aria-hidden`. |
| `complete-composition` | warn | A composable component used without a part it requires, listed in `meta.composition` of its `registry-item.json`: DialogContent, AlertDialogContent, SheetContent and DrawerContent without their Title, which gives the dialog its accessible name. | The part anywhere in the subtree (wrappers and conditional branches included), `aria-label` or `aria-labelledby` on the element in its place, and anything Drift cannot see into: a spread on the element, an expression child (`{children}`, `{renderHeader()}`, `.map(…)`) or a project component in its structure. |
| `no-theme-overrides` | warn | A colour set for dark mode only, on any element: `dark:bg-surface-muted`, `dark:text-[#fff]`, `[[data-color-scheme=dark]_&]:fill-primary`. Tokens already switch between light and dark with `light-dark()`, so a dark-only colour forks the theme at one call site. | Non-colour utilities under `dark:` (`dark:hidden`, `dark:border-2`, `dark:shadow-lg`), and files in the components folder, where the design system defines its own colours. |

## Copy rules

The design system's voice lives in `copy.json` next to its tokens: the Korean speech level (해요체 by default) and spelling choices, and `terms`, words its products do not use with what to write instead. A product adds `copy` to `pottery.config.ts` to change the settings or add terms. These rules read what a person reads: JSX text, text attributes (`aria-label`, `title`, `placeholder`, `alt`, `label`, …), `labels={{ … }}` and the strings in `sample({ … })`. Stories are outside Drift's default scope.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `copy-terms` | warn | A term from `copy.json` (`하실 수`, `오류가 발생했습니다`, `click here`, `successfully`, …), with what to write instead and why. A Korean sentence that ends in the other speech level: `없습니다` in a 해요체 design system. | Code strings (class names, ids, `data-*`), and 합니다체 when `ko.formalForWarnings` is on. |
| `hardcoded-josa` | warn | A particle whose form depends on the word before it, glued to an inserted value: `` `${name}을` ``, `{item}를`. Use `josa(value, "을/를")` from `@/lib/format`. | Words that only start like a particle (`${n}이번`, `${n}가지`), and particles that never change (의, 도, 만). |
| `locale-free-format` | warn | `toLocaleString()`, `toLocaleDateString()` and `toLocaleTimeString()` without a locale; money written by hand after a value (`` `${n}원` ``, `{n}원`); a date put together from `getMonth()`, `getDate()` and the like. Use `@/lib/format`. | A locale passed explicitly, and words that start with 원 (`원짜리`). |

## Unfinished-page rules

Signs of a page nobody finished writing, which generated screens show most often. The text rules read the same text as the copy rules, plus string children (`{"…"}`), and run without `copy.json`.

| Rule | Level | Flags | Allows |
| --- | --- | --- | --- |
| `filler-copy` | warn | Filler text: lorem ipsum, a generic label with a number as the whole text or its start (`Item 1`, `Feature one:`, `항목 1`, `기능 하나`), a lone `Test` or `테스트`, and `placeholder text`, `sample content`, `예시 텍스트`, `더미 콘텐츠` and the like. Write the real words, or realistic text in `sample({ en, ko })`. | The same words inside real copy (`Step 1 of 3`, `Add item 2 to the cart`, `Test connection`, `내용이 없어요`), code strings, and code values in sample data (`id`, `status`, `href`, …). |
| `emoji-icon` | warn | An emoji standing in for an icon in a heading (`h1`–`h6`, `Heading`, a design-system `…Title`, `PageShell`'s `title`), a button (`<button>`, Button, Toggle, ToggleGroupItem) or a menu item (`…MenuItem`, `MenubarItem`, `CommandItem`, `role="menuitem"`): `<h2>🚀 Launch</h2>`. Screen readers read its name and it looks different on every platform; use a `lucide-react` icon with `aria-hidden`. | Emoji in running text and badges, and text symbols that are not emoji by default (`©`, `→`, `✓`). |
| `invented-metric` | warn | A number written into copy as a boast: a multiplier or a percentage followed by a claim (`10× faster`, `3x more features`, `99.9% uptime`, `40% fewer tickets`, `95% of customers`, `3배 빠른`, `30% 단축`, `만족도 98%`). | A number inserted from data (`{ratio}× faster`, `` `${pct}% uptime` ``, `@/lib/format` output), and a multiplier or percentage that claims nothing (`2×` playback, `1920x1080`, `40% done`, `50% off`, `업로드 40% 완료`). |
| `formatted-number-prop` | warn | A string passed as `value` or `previous` to `Stat` (`@/components/ui/stat`): a literal (`value="₩48,200,000"`), a template, a `format…()` call, `String()`, `toFixed()` or `toLocaleString()`. The message gives the raw number and the `format` to pass when it can read them back (`value={48200000}` with `format="currency"`). | A number, `null`, and a variable or expression Drift cannot tell is a string. A component named `Stat` from anywhere else. |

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
