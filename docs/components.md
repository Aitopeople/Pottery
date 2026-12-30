# Using the components

How the default design system's components expect to be used. These hold for every component that
`pottery add` installs.

## Discovering behavior

The [default guide](../design-system/discovery.json) links Foundations and Patterns to capability IDs in Components. It adds no installation edges. A system can omit this file. Groups label the primary picker location, while related tasks may refer to an item in several places. The dashboard preserves story titles as a fallback.

Use `pottery find --kind component "chart legend" --json` to get a component and, for a specific match, its `capability`. Optional `search` phrases live with the capability in the registry source and may use either language. Public exports take precedence. Read the import from `write`, never from a metadata ID. For related decisions, `pottery info chart --json --brief --spec` includes applicable `guidance` when available. Missing or ambiguous results are a reason to inspect the available features or compose locally.

## Reading a component contract

Use `pottery info card --json --brief` to discover behavior. Request `--spec` for the full cases, examples and declarations. The same lookup accepts a recipe or effect name. A missing search term does not rule out a design. Check what the caller can supply, what can be composed or styled, and what needs local code.

Each entry in `registry-item.json` has one `meta.contract` for all its public names. The registry builder carries it into `meta.pottery.contract` and the CLI exposes it as `contract`. Keep the English `spec.md` for reasoning and trade-offs. Localize search phrases, UI labels and sample data separately.

For bundled components, keep Korean display copy in the dashboard's [contract messages](../packages/dashboard/app/messages/contract.ko.json) and [preview names](../packages/dashboard/app/messages/preview-names.ko.json). Match the English phrase exactly. Identifiers, source test names, commands and recorded results stay in their original form. Switching the dashboard language preserves verification history.

| Field | What to put there |
| --- | --- |
| `capabilities` | Describe behavior and name the exports that provide it. Use `built-in`, `composable`, `extensible` or `caller-owned` for each responsibility. A component can have several. Use documented props for actual API calls. |
| `verificationCases` | Identify the capability, initial conditions, action, observable expectation and evidence. A unit reference points at a file and test name. A keyboard reference requires a preview with a keyboard flow. In version 2, use `checks` to separate measurable expectations from conditional review. |
| `examples` | Optional compositions with a description and preview target. A case and an example can reference the same target. An empty list is valid. |

Use stable item-qualified IDs such as `card.slot-styles` for links only. They are metadata. Each `file.stories.tsx::Export` identifies a runnable preview. Keep file names and exports stable when changing its role. An installed example file can contain verification cases and optional compositions. `--minimal` omits that file while leaving the catalog readable.

### Choosing a verification check

Version 1 stays readable, including legacy `manual` references. In version 2 use `evidence.kind = "checks"` to delegate individual assertions to the case's `checks` list. Keep the parent case and its original preview references. Count an open review only when its condition applies. An unmeasured part of the parent's expectation remains unconfirmed.

Give every check a unique ID prefixed by the case ID, an observable `expected` result and a `targets` array. Choose one of the following pairs.

| Method | Validator | Required evidence |
| --- | --- | --- |
| `unit` | `named-test` | Local `file` and exact `test` name. Use empty targets, including for libraries without previews. |
| `browser` or `interaction` | `case-probe` | Representative targets from the parent case, a registered assertion and the smallest set of supported `conditions` needed to observe it. |
| `agent` or `human` | `contextual-review` | A `when` condition for opening a review and a record of the relevant decision or environment. |

For example, `card.rows` uses `["baseline", "viewport:360 input:touch"]` and `aurora.reduced` uses `["motion:reduce"]`. Existing probes without conditions retain their previous schedule. A keyboard case uses its tagged flow. In an installed app use `pottery verify --case card.rows --plan` to inspect the selection and omit `--plan` to run it. This does not cover unit tests, contextual decisions or downstream consumers. Keep examples open to other content, layouts and uses.

In this repository run `pnpm test:cases utils.verify-ime checkbox.review-selection` for specific checks, or `pnpm test:cases utils` for one item's source unit checks. Overlapping requests for the same file and test run once. Each selector must match at least one source test. This command verifies only the named source assertions. Browser observations and installed consumer results require their own evidence. A registry entry by itself never counts as a pass.

For example, put a product photograph behind arbitrary content with `Card.classNames`. The caller chooses the crop, overlay, text contrast, inventory and destination. Test that the intended action remains usable when the image fails. A store-specific component is optional. If a behavior is missing, implement it locally and propose sharing it once the public behavior and its checks are clear. Obtain approval before changing shared behavior.

## Checking one component

```sh
pottery find --kind component "previous and next page numbers"
pottery info pagination --json --brief --spec
pottery add pagination --dry-run --json
```

Use `spec.role` and `spec.usage` to check the fit. Read `spec.decisions` for choices the caller makes, when the author supplies that section. Keep `spec.examples`, stories and example-only dependencies separate from those choices. For Pagination, the caller supplies `page`, `pageCount` and `onPageChange`. A story's page count belongs to that example.

- `--spec` adds local TypeScript declarations and `required` to `registryProps`, including callbacks. Check `composition` for required parts and alternatives. Inherited library props and unresolved types need the project's typecheck. Compare the installed implementation if `installed.modified` lists files.
- `spec.locale` reports the language of the returned text. Default components maintain one English `spec.md`. `--lang ko` selects Korean guidance where available. A missing specification yields `spec: null`.
- In the installation preview, `checks` groups file paths by action. Save local work before any `preserveLocal` overwrite. Compare `compareLocal` files with incoming changes and check `checkDependency` against new consumers. Review `checkApi` and `inspectCallers` before updating. An empty list cannot establish compatibility.
- For a whole page, `pottery build "<idea>" --json` returns `idea`, `approach` and `components`. Choose the layout and the parts you need.

<details lang="ko">
<summary>컴포넌트 하나를 확인하는 방법</summary>

위 명령에 `--lang ko`를 붙이면 한국어로 본다. `spec.role`과 `spec.usage`에서 역할과 쓰임을 확인한다. 작성자가 제공한 `spec.decisions`에는 호출하는 쪽이 정할 내용이 담긴다. `spec.examples`, 스토리, 예시 전용 의존 항목은 별도로 살핀다. Pagination의 `page`, `pageCount`, `onPageChange`는 호출하는 쪽이 제공한다. 스토리의 페이지 수는 그 예시에서만 쓴다.

- `--spec`을 붙이면 `registryProps`에 콜백을 포함한 로컬 타입 선언과 필수 여부(`required`)가 추가된다. 필수 부품과 대체 속성은 `composition`에서 확인한다. 라이브러리에서 상속한 속성과 해석되지 않은 타입은 프로젝트에서 타입 검사를 실행한다. `installed.modified`에 파일이 있으면 설치본도 대조한다.
- `spec.locale`은 명세 원문의 언어다. 기본 컴포넌트 명세는 영문 `spec.md` 하나로 관리한다. `--lang ko`를 지정하면 연결된 안내를 한국어로 읽을 수 있다. 명세가 없으면 `spec: null`이 나온다.
- 설치 미리보기의 `checks`는 확인할 파일을 행동별로 묶는다. `preserveLocal`은 덮어쓰기 전 수정본을 보관할 파일, `compareLocal`은 새 버전과 비교할 파일, `checkDependency`는 새 호출부와 대조할 의존 항목이다. 업데이트 전에 `checkApi`와 `inspectCallers`도 확인한다. 빈 목록만으로 호환성을 판단할 수 없다.
- 페이지 전체를 다룰 때 `pottery build "<아이디어>" --json`은 `idea`, `approach`, `components`를 반환한다. 사용할 컴포넌트와 페이지 배치는 직접 정한다.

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

For components that use [PotteryProvider](../design-system/components/pottery-provider/spec.md), set `locale` and `timeZone` at the app boundary. A nested provider inherits any omitted setting. Without a provider, `useLocale` can read the browser document language. The server starts in English, so supply the locale explicitly for consistent server rendering. Dashboard previews can override the provider language.

Use your product's translations for content. Where a component exposes `labels`, override the relevant built-in or accessible names directly.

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

`--as` takes one component at a time and a kebab-case name no registry item has; it refuses to write over a file unless `--overwrite` is passed. Recipes are installed, not copied, and library items (`utils`, `effects`, `motion-base`) are shared code with nothing to start a one-off from. Catalog effects have the same command: `pottery add effect grain --as film-grain`.

## Overriding classes

Layout classes you pass win. `cn` drops a component's own width, height, margin, flex or grid placement class when a later one sets the same property under the same variants, so `<Input className="w-[10rem]" />` is 10rem wide. Everything else is joined, not merged: when `className` repeats a look a component already sets (`p-0` on a padded dialog, `text-right` on a left-aligned table head), Tailwind's stylesheet order decides which wins, not the order you wrote. So components expose those choices as props instead: `align` on TableHead and TableCell, `fit` on PopoverContent, `flush` on DialogContent, `shape` on Skeleton, `headingLevel` on headings. Use `className` for what the component leaves open (width, margin, layout around it). The design system's tests render every story and fail on an element that carries two classes for the same property.

## Icons

Pottery uses named Lucide imports for default interface icons. The [icon utilities](../design-system/components/utils/pottery-icons.tsx) let a product substitute glyphs by name with `PotteryIcons`. Scope an override to a control, a section or the whole app. A component with an icon slot also accepts your own content. Charts, logos and illustrations can use their own drawing methods.

Default glyph sizes are 12, 16, 20 and 24px. Choose a control surface and a pointer target independently of the glyph. See the [interaction guidance](../design-system/FOUNDATIONS.md). Give icon-only actions accessible names and keep decorative glyphs hidden from assistive technology.
