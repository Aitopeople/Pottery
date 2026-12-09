# Using the components

How the default design system's components expect to be used. These hold for every component that
`pottery add` installs.

## Sample text in two languages

Previews follow the dashboard language too. Stories and example pages write their sample text with `sample()` from `@/lib/sample`, which comes with the `utils` item along with `@/lib/format` (money, large numbers, dates, ranges, counts and Korean particles, in Korean and English):

```tsx
import { sample } from "@/lib/sample";

export default { component: Button, args: { children: sample({ en: "Save", ko: "저장" }) } };
```

Pottery's preview sets the language before any story loads and reloads when you switch it. Outside the preview (Storybook, your app) `sample()` returns English; set `globalThis.__POTTERY_LOCALE__ = "ko"` first, for example in `.storybook/preview.ts`, to see Korean.

## Built-in text

Components ship their own text (Previous/Next, Copy, Close, empty states, screen-reader labels) in English. Content props keep their names (`placeholder`, `emptyText`, `empty`, `label`); other built-in text goes in a `labels` prop where you pass only the entries to change:

```tsx
<Pagination page={page} pageCount={12} onPageChange={setPage} labels={{ previous: "이전", next: "다음" }} />
```

A product in one language can instead change the defaults in its installed copy: `pottery add` never overwrites a file the team edited, and keeps the untouched copy in `.pottery/base/` to diff against. Stories pass Korean with `sample({ en: undefined, ko: { … } })`, so English keeps the defaults.

## Overriding classes

`cn` joins class strings; it does not merge them. When `className` repeats a property a component already sets (`p-0` on a padded dialog, `text-right` on a left-aligned table head), Tailwind's stylesheet order decides which wins, not the order you wrote. So components expose those choices as props instead: `align` on TableHead and TableCell, `fit` on PopoverContent, `flush` on DialogContent, `shape` on Skeleton, `headingLevel` on headings. Use `className` for what the component leaves open (width, margin, layout around it). The design system's tests render every story and fail on an element that carries two classes for the same property.

## Icons

Two kinds of icons, handled differently:

- **A component's own affordances** (checkbox check, select and accordion chevrons, spinner) are inline SVG in the component source. Installing a component never pulls in an icon package, and Base UI parts take children, so a team can swap any of them.
- **Content icons** (in stories, examples, buttons, empty states) come from one icon set chosen by the design system. The default design system uses [Lucide](https://lucide.dev) (`lucide-react`). A component whose files import it lists `lucide-react` in its `registry-item.json` dependencies, and `pottery add` prints the `pnpm add` line.

The dashboard's own UI also uses Lucide; it is bundled into the dashboard, so product projects do not install it for that.
