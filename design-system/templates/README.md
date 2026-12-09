# Page templates

A page template is a whole page an agent or a person starts from instead of composing a page from
components. It fixes the **frame** (the shell, widths, spacing rhythm, responsive behavior and where each
state shows) and guides the **composition** (which sections, how many, in what order) with principles and
their reasons, so a page fits its job instead of the template's shape.

This file is the contract the template work is built against: the folder layout, the registry item, what
installs where, the sections of `template.md`, and the APIs of `PageShell` and `Stat`. Change it only
together with everything that reads it.

## Principles

| Principle | What it means |
| --- | --- |
| Frame fixed, composition by principle | The frame lives in `PageShell`, a component: a page that needs another frame changes the component, which Drift reports (`modified-component`). Sections are content: add, drop and reorder them by the template's principles |
| Brief before template | The job and the breadboard decide the structure; the template is picked to fit them, never the other way round |
| A way out | When no template fits, start from `PageShell` alone. Every template says when not to use it |
| Variants by question | A kind of page has variants by the question it answers (`dashboard-overview`, `dashboard-comparison`), so picking one is a decision |
| Measured | The evals include a request no template fits; a template that makes that request score lower on `fit` is a regression |

## Folder

```
design-system/templates/<name>/
  page.tsx               the assembled page; frame from PageShell, sections from parts/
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
      "notFor": ["one record's detail", "a dashboard of headline numbers"],
      "parts": { "ListToolbar": "required", "BulkActions": "optional", "RowPreview": "example" }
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
6. `## Composition`: the principles for adding, dropping and ordering sections, each with its reason.
7. `## States`: a table `| State | Story |`, every state the page ships with.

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

## Working on templates in parallel

Several branches build on this contract at once. To merge cleanly:

- Do not commit generated output: `design-system/registry/**` and `examples/**` copies are rebuilt once,
  when the branches are merged.
- New user-facing strings need English and Korean, as everywhere in the repository.
- A part that two templates need is written once, in the template that needs it first, and imported by
  path from the other; promoting it to a block is a later decision.
