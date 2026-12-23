# Using the components

How the default design system's components expect to be used. These hold for every component that
`pottery add` installs.

## Checking one component

```sh
pottery find --kind component "previous and next page numbers"
pottery info pagination --json --brief --spec
pottery add pagination --dry-run --json
```

Use `spec.role` and `spec.usage` to check the fit. Read `spec.decisions` for choices the caller makes, when the author supplies that section. Keep `spec.examples`, stories and example-only dependencies separate from those choices. For Pagination, the caller supplies `page`, `pageCount` and `onPageChange`. A story's page count belongs to that example.

- `--spec` adds local TypeScript declarations and `required` to `registryProps`, including callbacks. Check `composition` for required parts and alternatives. Inherited library props and unresolved types need the project's typecheck. Compare the installed implementation if `installed.modified` lists files.
- `spec.locale` identifies the text returned. Korean falls back to English when the Korean file is missing. A missing spec yields `spec: null`. Omit `--spec` for a smaller lookup.
- In the installation preview, `checks` groups file paths by action. Save local work before any `preserveLocal` overwrite. Compare `compareLocal` files with incoming changes and check `checkDependency` against new consumers. Review `checkApi` and `inspectCallers` before updating. An empty list cannot establish compatibility.
- For a whole page, `pottery build "<idea>" --json` lists `components` independently of optional page references. You can use any component directly.

<details lang="ko">
<summary>컴포넌트 하나를 확인하는 방법</summary>

위 명령에 `--lang ko`를 붙이면 한국어로 본다. `spec.role`과 `spec.usage`에서 역할과 쓰임을 확인한다. 작성자가 제공한 `spec.decisions`에는 호출하는 쪽이 정할 내용이 담긴다. `spec.examples`, 스토리, 예시 전용 의존 항목은 별도로 살핀다. Pagination의 `page`, `pageCount`, `onPageChange`는 호출하는 쪽이 제공한다. 스토리의 페이지 수는 그 예시에서만 쓴다.

- `--spec`을 붙이면 `registryProps`에 콜백을 포함한 로컬 타입 선언과 필수 여부(`required`)가 추가된다. 필수 부품과 대체 속성은 `composition`에서 확인한다. 라이브러리에서 상속한 속성과 해석되지 않은 타입은 프로젝트에서 타입 검사를 실행한다. `installed.modified`에 파일이 있으면 설치본도 대조한다.
- `spec.locale`은 실제 명세 언어다. 한국어 파일이 없으면 영어로 보고, 명세가 없으면 `spec: null`이 나온다. 간단히 조회하려면 `--spec`을 뺀다.
- 설치 미리보기의 `checks`는 확인할 파일을 행동별로 묶는다. `preserveLocal`은 덮어쓰기 전 수정본을 보관할 파일, `compareLocal`은 새 버전과 비교할 파일, `checkDependency`는 새 호출부와 대조할 의존 항목이다. 업데이트 전에 `checkApi`와 `inspectCallers`도 확인한다. 빈 목록만으로 호환성을 판단할 수 없다.
- 페이지 전체를 다룰 때 `pottery build "<아이디어>" --json`은 참고용 페이지 예시와 별개로 `components`를 찾는다. 컴포넌트는 각각 바로 쓸 수 있다.

</details>

## Sample text in two languages

Previews follow the dashboard language too. Stories and example pages write their sample text with `sample()` from `@/lib/sample`, which comes with the `utils` item along with `@/lib/format` (money, large numbers, dates, ranges, counts and Korean particles, in Korean and English):

```tsx
import { sample } from "@/lib/sample";

export default { component: Button, args: { children: sample({ en: "Save", ko: "저장" }) } };
```

Pottery's preview sets the language before any story loads and reloads when you switch it. Outside the preview (Storybook, your app) `sample()` returns English; set `globalThis.__POTTERY_LOCALE__ = "ko"` first, for example in `.storybook/preview.ts`, to see Korean.

In your app nothing sets that variable, so text a page takes from `sample()` stays English there even under `<html lang="ko">`. `pottery verify` renders pages and the stories in the page folders once more with only the page language set (`lang:page`) and warns about text, placeholders and `aria-label`s that stay as they are in English. Text from the story file itself does not count, and the story's `flow` is not played. Write product text with your own messages, and format values with `useFormat()`.

## Built-in text

Components ship their own text (Previous/Next, Copy, Close, empty states, screen-reader labels) in English. Content props keep their names (`placeholder`, `emptyText`, `empty`, `label`); other built-in text goes in a `labels` prop where you pass only the entries to change:

```tsx
<Pagination page={page} pageCount={12} onPageChange={setPage} labels={{ previous: "이전", next: "다음" }} />
```

A product in one language can change the defaults in its installed copy. By default, `pottery add` retains local edits and keeps the original in `.pottery/base/` for comparison. Passing `--overwrite` can replace those edits. Stories pass Korean with `sample({ en: undefined, ko: { … } })`, so English keeps the defaults.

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

Layout classes you pass win. `cn` drops a component's own width, height, margin, flex or grid placement class when a later one sets the same property under the same variants, so `<Input className="w-[10rem]" />` is 10rem wide. Everything else is joined, not merged: when `className` repeats a look a component already sets (`p-0` on a padded dialog, `text-right` on a left-aligned table head), Tailwind's stylesheet order decides which wins, not the order you wrote. So components expose those choices as props instead: `align` on TableHead and TableCell, `fit` on PopoverContent, `flush` on DialogContent, `shape` on Skeleton, `headingLevel` on headings. Use `className` for what the component leaves open (width, margin, layout around it). The design system's tests render every story and fail on an element that carries two classes for the same property.

## Icons

Two kinds of icons, handled differently:

- **A component's own affordances** (checkbox check, select and accordion chevrons, spinner) are inline SVG in the component source. Installing a component never pulls in an icon package, and Base UI parts take children, so a team can swap any of them.
- **Content icons** (in stories, examples, buttons, empty states) come from one icon set chosen by the design system. The default design system uses [Lucide](https://lucide.dev) (`lucide-react`). A component whose files import it lists `lucide-react` in its `registry-item.json` dependencies, and `pottery add` prints the `pnpm add` line.

The dashboard's own UI also uses Lucide; it is bundled into the dashboard, so product projects do not install it for that.
