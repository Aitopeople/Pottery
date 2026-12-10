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

## Starting a one-off from a component

When a screen needs something the design system does not have, and the closest component is a good start, copy it under a new name instead of editing the installed one:

```sh
pottery add button --as status-button
```

The copy goes to the components folder as `status-button.tsx` and `status-button.stories.tsx`. What carried the component's name carries the new one: the exports and their types (`Button` → `StatusButton`, `ButtonProps` → `StatusButtonProps`), `data-slot` values and the selectors on them, the stories' title, and the import paths between its files. Names that do not start with the component's (`HStack` in `stack`), comments, and names from other modules stay as they are.

Each file starts with `// pottery: status-button started as a copy of button@<version> …`. From there it is the product's own code:

- It is not recorded in `pottery.lock`, and `pottery add` never touches it, with or without `--overwrite`. The component it came from is neither changed nor installed; the components the copy imports are installed as usual.
- Drift checks the file as product code (a raw `<button>` in it is reported, as in a page), and where the copy is used the usage rules for design-system components (`layout-only-classname`, `no-reach-in-selectors`) do not apply: it is yours to restyle. Value rules still do.
- A design-system component that styles its children by slot (`*:data-[slot=button]`) no longer matches the copy.

`--as` takes one component at a time and a kebab-case name no registry item has; it refuses to write over a file unless `--overwrite` is passed. Page templates and recipes are installed, not copied, and library items (`utils`, `effects`, `motion-base`) are shared code with nothing to start a one-off from. Catalog effects have the same command: `pottery add effect grain --as film-grain`.

## Overriding classes

`cn` joins class strings; it does not merge them. When `className` repeats a property a component already sets (`p-0` on a padded dialog, `text-right` on a left-aligned table head), Tailwind's stylesheet order decides which wins, not the order you wrote. So components expose those choices as props instead: `align` on TableHead and TableCell, `fit` on PopoverContent, `flush` on DialogContent, `shape` on Skeleton, `headingLevel` on headings. Use `className` for what the component leaves open (width, margin, layout around it). The design system's tests render every story and fail on an element that carries two classes for the same property.

## Icons

Two kinds of icons, handled differently:

- **A component's own affordances** (checkbox check, select and accordion chevrons, spinner) are inline SVG in the component source. Installing a component never pulls in an icon package, and Base UI parts take children, so a team can swap any of them.
- **Content icons** (in stories, examples, buttons, empty states) come from one icon set chosen by the design system. The default design system uses [Lucide](https://lucide.dev) (`lucide-react`). A component whose files import it lists `lucide-react` in its `registry-item.json` dependencies, and `pottery add` prints the `pnpm add` line.

The dashboard's own UI also uses Lucide; it is bundled into the dashboard, so product projects do not install it for that.
