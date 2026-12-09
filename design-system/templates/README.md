# Page templates

A page template is a whole page an agent or a person starts from instead of composing a page from
components. It fixes the **frame** (the shell, widths, spacing rhythm, responsive behavior and where each
state shows) and guides the **composition** (which sections, how many, in what order) with principles and
their reasons, so a page fits its job instead of the template's shape.

This file is the contract the template work is built against: the folder layout, the registry item, what
installs where, the sections of `template.md`, `content.ts`, and the APIs of the components templates stand on. Change it only
together with everything that reads it.

## Principles

| Principle | What it means |
| --- | --- |
| Frame fixed, composition by principle | The frame lives in `PageShell`, a component: a page that needs another frame changes the component, which Drift reports (`modified-component`). Sections are content: add, drop and reorder them by the template's principles |
| Brief before template | The job and the breadboard decide the structure; the template is picked to fit them, never the other way round |
| A way out | When no template fits, start from `PageShell` alone. Every template says when not to use it |
| Variants by question | A kind of page has variants by the question it answers (`dashboard-overview`, `dashboard-comparison`), so picking one is a decision |
| Measured | The evals include a request no template fits; a template that makes that request score lower on `fit` is a regression |
| Context in one place | People and agents bring their own context (the entity, its fields, its states, its actions). Everything a template knows about its example domain lives in `content.ts`, so adapting a template means rewriting that one file. A blank in the context is asked about or marked as an assumption, never filled with the example's value |
| Examples are meant to be replaced | Each template uses a different example domain, so an agent can tell an example from a pattern. The evals measure sample terms left in a page built for another domain (`sampleLeak`) |
| Regional services plug in | Pottery serves global and Korean teams: a template or component ships a flow (search an address, export a file) with a slot for the provider, never a hard-wired regional service. Korea-specific parts are `optional` or `example` and render only in the Korean stories |
| What is copied stays small | States, data adapters and inputs are imported components and libraries; a template copies only its composition and its `content.ts`, so an upgrade has less to compare |

## Folder

```
design-system/templates/<name>/
  page.tsx               the assembled page; frame from PageShell, sections from parts/
  content.ts             the example domain: entity names, fields, states, actions, sample rows (below)
  parts/<Part>.tsx       named sections (KpiStrip, ListToolbar …): the block candidates
  page.stories.tsx       a story per state; states after a click are stories with a flow
  template.md            the spec, in English (agents read it)
  template.ko.md         the Korean copy, same sections and rows
  registry-item.json     authoring metadata (below)
```

Template names are kebab-case and say the page's job: `list-page`, `dashboard-overview`,
`dashboard-comparison`, `settings-page`. Part names are PascalCase and say what the part shows.

Sample text uses `sample({ en, ko })`; numbers, money and dates go through `@/lib/format`. Pages import
design-system components through `@/components/ui/<name>`, like every other source in the design system.

## registry-item.json

The same authoring shape as a component's, with three differences:

```json
{
  "name": "list-page",
  "title": "List page",
  "description": "A list of records with search, filters, row actions and every state off the normal path",
  "i18n": { "ko": { "description": "…" } },
  "registryDependencies": ["page-shell", "table", "empty", "skeleton", "alert", "pagination"],
  "files": [
    { "path": "page.tsx", "target": "list-page.tsx", "type": "registry:page" },
    { "path": "parts/ListToolbar.tsx", "target": "list-page/parts/ListToolbar.tsx", "type": "registry:component" },
    { "path": "page.stories.tsx", "target": "list-page.stories.tsx", "type": "registry:example" }
  ],
  "meta": {
    "owner": "@design-system",
    "maturity": { "base-ui": "experimental" },
    "template": {
      "question": "Which records are there, and what can I do with them?",
      "keywords": ["list", "table", "records", "index", "목록", "테이블"],
      "notFor": [
        { "when": "one record's detail", "instead": "detail-page" },
        { "when": "a few items that fit on one screen without search", "instead": "page-shell" }
      ],
      "parts": { "ListToolbar": "required", "BulkActions": "optional", "RowPreview": "example" },
      "context": [
        { "key": "entity", "required": true, "en": "What one row is", "ko": "한 행이 무엇인지" },
        { "key": "fields", "required": true, "en": "The columns people scan and search by", "ko": "훑어보고 검색하는 열" },
        { "key": "rowActions", "required": false, "en": "What can be done to one row", "ko": "한 행에 할 수 있는 작업" }
      ],
      "sampleTerms": ["order", "orders", "주문", "주문번호", "결제 금액"]
    }
  }
}
```

- File types: `registry:page` (the page), `registry:component` (a part), `registry:example` (stories).
  These match shadcn's registry file types.
- The built item's `type` is `registry:block`, as in shadcn, and the template metadata is under
  `meta.pottery.template`. The registry index lists templates with their `template` metadata, so `find`,
  `info` and `build` read them without the sources.
- `meta.template.parts` marks each part `required`, `optional` or `example` (a part that shows the kind of
  thing that goes there and is meant to be replaced or deleted).
- `meta.template.notFor` lists requests the template does not fit, each with `instead`: another template's
  name, or `page-shell`. `pottery build` shows `instead` as the next pick. A plain string is still read, as a
  `when` with no `instead`, so older items keep working.
- `meta.template.context` is what the template needs to know from the request, keyed by the field of
  `content.ts` it fills. `pottery build` lists it under the pick, so an agent knows what to find in the brief.
  `required: true` means the page cannot be built right without it: ask, or mark the assumption.
- `meta.template.sampleTerms` are the words of the example domain (en and ko). They must not survive in a
  page built for another domain; the evals count them (`sampleLeak`).

## content.ts

Every template has a `content.ts` next to `page.tsx`: the only file that knows the example domain. Parts and
the page read typed values from it and never name the domain themselves.

```ts
// list-page/content.ts
import type { ListContent } from "./parts/types";
export const content: ListContent<Order> = {
  entity: { one: sample({ en: "order", ko: "주문" }), many: sample({ en: "orders", ko: "주문" }) },
  fields: [/* column definitions: key, header, cell, searchable, align */],
  statuses: [/* value, label, tone */],
  rowActions: [/* id, label, tone */],
  rows: [/* sample rows, worst cases included */],
};
```

The type (`ListContent`, `QueueContent`, `DetailContent`, `FormContent` …) lives with the parts and is
generic over the row, so a project's own content type-checks against the same shape. Stories pass variants of
`content` (empty rows, long text, one row) instead of editing the page.

## Installed files

`pottery add` writes one comment line at the top of every file it installs for a template:

```ts
// pottery: list-page@0.2.0 base-ui sha256:3f9a1c2b7d4e (edit freely; pottery.lock compares against this)
```

The hash is the first 12 hex characters of the file's sha256 as shipped, before the comment. `pottery.lock`
records the same hash, so `modified` and a later update compare against it, and an agent reading the file
knows where it came from.

## Where `pottery add <template>` installs

Targets are relative to the project's first `preview.pages` folder (`src/pages` by default):

| File type | Installs to |
| --- | --- |
| `registry:page` | `src/pages/<target>` |
| `registry:component` | `src/pages/<target>` (so `src/pages/list-page/parts/ListToolbar.tsx`) |
| `registry:example` | `src/pages/<target>` |

`registryDependencies` install as components do. `pottery.lock` records a template like a component
(name, version, file hashes), so `modified` works the same way.

## template.md

Sections, in this order (the Korean copy has the same sections and the same number of rows in every table):

1. `# <Title>` and one line: the question this page answers.
2. `## Use when`: the requests it fits, as bullets.
3. `## Not for`: requests it does not fit, each with what to start from instead (another template, or
   `PageShell` alone).
4. `## Frame`: what `PageShell` fixes here (width, header, filters row, sidebar or not) and where each state
   shows. Not to be changed on a page.
5. `## Parts`: a table `| Part | Required, optional or example | What it shows | Why |`.
6. `## Context`: a table `| Context | content.ts | Example here | Required |`: what the request has to say,
   where it goes, and the example domain's value. The same rows as `meta.template.context`.
7. `## Composition`: the principles for adding, dropping and ordering sections, each with its reason.
8. `## States`: a table `| State | Story |`, every state the page ships with.

## PageShell (`@/components/ui/page-shell`)

```tsx
<PageShell
  title="Orders"                       // the page's one h1
  description="23 orders today"        // optional, under the title
  actions={<Button>New order</Button>} // optional, the header's end; wraps under the title when narrow
  filters={<ListToolbar … />}          // optional, one row under the header: page-wide filters only
  sidebar={<Sidebar … />}              // optional, navigation; without it the page is one column
  width="default"                      // "default" | "wide" | "full": the content's max width
>
  <Section>…</Section>                 // children are the page's sections
</PageShell>
```

`PageShell` owns the header, the filters row, the content width, the gutters and the space between
sections; a page passes content, never layout classes. `width` maps to the container tokens (`default` is
`container.2xl`, `wide` is none with gutters, `full` has no max width).

## Stat (`@/components/ui/stat`)

```tsx
<StatGroup label="This month">            // a strip of up to 6; lays them out, never sized by the page
  <Stat label="Revenue" value={48200000} format="currency" previous={44600000} goodWhen="up" />
  <Stat label="Refund rate" value={2.4} format="percent" previous={2.9} goodWhen="down" hint="Of paid orders" />
</StatGroup>
```

- `value` is a raw number, or `null` for a missing one (it shows a dash). Never a formatted string.
- `format`: `"number" | "compact" | "currency" | "percent"`, through `@/lib/format`. `percent` takes
  percentage points (2.4 is 2.4%). `currency` defaults to KRW, `currency="USD"` changes it.
- `previous` is the same measure for the period before, in the same unit; without it no change is shown.
- `goodWhen`: `"up" | "down" | "neutral"`, which direction is good news; it decides the change's tone,
  and the change is always written in words and with a sign, never colour alone.

## Batch 2: the components the next templates stand on

The next templates (`detail-page`, `form-page`, `queue-page`, `status-page`) need these first. Each starts
`experimental`, with spec.md and spec.ko.md, stories, tests and English `labels` defaults. The props below are
the contract; a component may add props, never rename or drop these.

**DataTable, server mode** (`data-table`, extended). The client mode stays the default.

```tsx
<DataTable
  columns={[{ key: "createdAt", header: "Requested", cell, sortable: true }]}
  rows={rows} getRowId={(r) => r.id}
  sort={{ key: "createdAt", direction: "desc" }}  // controlled; null for none
  onSortChange={(sort) => …}                       // makes `sortable` headers buttons with aria-sort
  loading={isFetching}                             // skeleton rows in the table's own size
/>
```

**`@/lib/table-query`** (new, in `utils`): the state of a list page, synced with the URL.

```ts
const q = useTableQuery({ page: 1, pageSize: 20, sort: null, tab: "requested", filters: {} }, { sync: "url" });
q.state;                       // { page, pageSize, sort, tab, filters }
q.setPage(2); q.setSort(s); q.setTab("collecting"); q.setFilters({ from, to, ids }); q.reset();
```

It never fetches: the page passes `q.state` to whatever loads its data.

**SearchPanel** (`search-panel`, new): the condition panel on top of a Korean back-office list.

```tsx
<SearchPanel onSearch={…} onReset={…} collapsible defaultOpen labels={…}>
  <SearchField label="Period">…</SearchField>
  <SearchField label="Order numbers"><MultiValueInput value={ids} onChange={setIds} /></SearchField>
</SearchPanel>
```

`MultiValueInput` takes values separated by commas, spaces or new lines and shows how many it read.

**Combobox, multiple** (`combobox`, extended): `multiple` with `value: string[]`, chips in the input, and the
IME rule below.

**DateRangePicker** (`date-range-picker`, new) and year navigation in `date-picker`.

```tsx
<DateRangePicker
  value={{ from, to }} onChange={…}
  presets="default"            // today, yesterday, last 7 / 30 days, this month, last month; or a list
  basis={{ options: [{ value: "requested", label: "Requested" }, …], value, onChange }}  // optional
/>
```

**TimeField** (`time-field`, new): `value: "HH:mm" | null`, `onChange`, `hourCycle: 12 | 24` (from the
locale by default), `minuteStep`.

**IME-safe Enter**: `isComposing(event)` in `@/lib/utils`; Enter while a Korean (or any IME) composition is
open does nothing in `input`, `combobox`, `autocomplete`, `command` and message inputs. Each spec says so.

**ErrorSummary** (`error-summary`, new): `errors: { id: string; message: string }[]`, `title`. Shown on submit
above the form; takes focus when it appears; each message links to its field (`#id`).

**DescriptionList** (`description-list`, new): `DescriptionList` with `DescriptionItem term`; one or two
columns by width. **Timeline** (`timeline`, new): `Timeline` with `TimelineItem time actor`; the newest first.

**MaskedValue** (`masked-value`, new): `value`, `masked` (what shows hidden), `onReveal: () => boolean |
Promise<boolean>` (the product checks permission and may log it), `labels`. Hidden until revealed; a reveal
that is refused says so.

**AddressField** (`address-field`, new): the flow only, no provider.

```tsx
<AddressField value={{ postcode, address, detail }} onChange={…} onSearch={(query) => provider.search(query)} />
// onSearch resolves to { postcode, address, extra? }[]; Kakao, juso.go.kr or Google Places are the product's choice
```

**BusinessNumberField** (`business-number-field`, new): ten digits shown as `000-00-00000`, the checksum
checked on blur; looking up the business's status is the product's job (`onVerify` optional).

**ExportDialog / ImportDialog** (`export-dialog`, `import-dialog`, new): the flow only; making, encrypting and
parsing files is the product's job.

```tsx
<ExportDialog
  scopes={[{ value: "page", count: 20 }, { value: "filtered", count: 1284 }, { value: "selected", count: 3 }]}
  columns={[…]} sensitive={{ reason: true, password: true }}   // optional; for personal data
  onExport={async ({ scope, columns, reason, password }) => …}
/>
<ImportDialog
  onDownloadTemplate={…} accept=".xlsx,.csv"
  onImport={async (file) => ({ succeeded: 482, failed: 18, downloadFailures: () => … })}
/>
```

## Batch 2: the templates

| Template | The question | Example domain |
| --- | --- | --- |
| `detail-page` | What state is this record in, and what happens next? | A member account |
| `form-page` | What do I enter to create or change a record? | A product listing |
| `queue-page` | Which requests are waiting, and how do I move them on? (a variant of `list-page`) | Return and exchange requests |
| `status-page` | Why can't I see this page, and where do I go? (404, 403, 500, maintenance) | None |

The four templates already shipped move to `content.ts`, `## Context`, structured `notFor` and
`sampleTerms` in the same batch; `list-page` also moves to the server-mode table and `table-query`.

## Working on templates in parallel

Several branches build on this contract at once. To merge cleanly:

- Do not commit generated output: `design-system/registry/**` and `examples/**` copies are rebuilt once,
  when the branches are merged.
- New user-facing strings need English and Korean, as everywhere in the repository.
- A part that two templates need is written once, in the template that needs it first, and imported by
  path from the other; promoting it to a block is a later decision.
