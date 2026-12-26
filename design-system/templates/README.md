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
| An example, not a frame to fit into | A template shows one page that works: its states, its behavior and one layout. The layout comes from `PageShell` (landing pages have `LandingFrame`), and a page built from it may change that layout, add, drop and reorder sections, or take only a part. What stays is what the states and the behavior protect |
| Brief before template | The job and the breadboard decide the structure; the template is picked to fit them, never the other way round |
| No template is an answer | Most kinds of page have no template here, and none is needed: compose the page from its content with components, grid and flex. `PageShell` is one layout such a page may use. Every template says when not to use it. In `notFor`, `"instead": "page-shell"` means "no template" (the value is kept for older readers), and `pottery build` says so |
| Variants by question | A kind of page has variants by the question it answers (`dashboard-overview`, `dashboard-comparison`), so picking one is a decision |
| Measured | The evals include a request no template fits; a template that makes that request score lower on `fit` is a regression |
| Context in one place | People and agents bring their own context (the entity, its fields, its states, its actions). Everything a template knows about its example domain lives in `content.ts`, so adapting a template means rewriting that one file. A blank in the context is asked about or marked as an assumption, never filled with the example's value |
| Examples are meant to be replaced | Each template uses a different example domain, so an agent can tell an example from a pattern. The evals measure sample terms left in a page built for another domain (`sampleLeak`) |
| Regional services plug in | Pottery serves global and Korean teams: a template or component ships a flow (search an address, export a file) with a slot for the provider, never a hard-wired regional service. Korea-specific parts are `optional` or `example` and render only in the Korean stories |
| What is copied stays small | States, data adapters and inputs are imported components and libraries; a template copies only its composition and its `content.ts`, so an upgrade has less to compare |

## Folder

```
design-system/templates/<name>/
  page.tsx               the assembled page; frame from PageShell (LandingFrame on a landing), sections from parts/
  content.ts             the example domain: entity names, fields, states, actions, sample rows (below)
  parts/<Part>.tsx       named sections (KpiStrip, RecordSummary …): the block candidates
  page.stories.tsx       a story per state; states after a click are stories with a flow
  template.md            the spec, in English (agents read it)
  template.ko.md         the Korean copy, same sections and rows
  registry-item.json     authoring metadata (below)
```

A part that two or more templates use lives in `design-system/templates/shared/parts/` instead. That folder is not
a template and has no registry item: each template lists the shared files it needs, with what they import, as
`{ "path": "../shared/parts/ListError.tsx", "target": "shared/parts/ListError.tsx" }`. So adding one template
writes its own folder and `shared/`, never another template's. `list-page` and `form-page` keep a `parts/types.ts` that re-exports
the shared types, so a product's `content.ts` imports the same path as before.

Template names are kebab-case and say the page's job: `list-page`, `dashboard-overview`,
`dashboard-comparison`, `settings-page`. Part names are PascalCase and say what the part shows.

Text, numbers, money and dates go through `useFormat()` in components (`f.text({ en, ko })`, `f.money(…)`), and
`content.ts` and files of sentences are functions of it (`contentIn(f)`). `sample()` is for stories only: it knows
the preview's language, not the product's. Pages import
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
    { "path": "parts/ListDetail.tsx", "target": "list-page/parts/ListDetail.tsx", "type": "registry:component" },
    { "path": "../shared/parts/ListToolbar.tsx", "target": "shared/parts/ListToolbar.tsx", "type": "registry:component" },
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

- File types: `registry:page` (the page), `registry:component` (a part), `registry:example` (stories), `registry:theme`
  (`theme.json`, the page theme of a template with colors of its own).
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
- `meta.template.surface` is `"app"` (a screen people work in) or `"marketing"` (a page people arrive at:
  landing, sign-in). Drift's `scene-in-app` takes the template's name from the installed file's provenance line,
  looks its surface up in the registry index, and warns about scroll scenes and marketing recipes on an app
  template's page. The eight templates shipped in 0.2.0 do not
  declare it and are taken as `"app"` by their names (`list-`, `detail-`, `form-`, `settings-`, `dashboard-`,
  `queue-`, `status-`); a template with any other name declares it, or Drift does not know its surface.

## content.ts

Every template has a `content.ts` next to `page.tsx`: the only file that knows the example domain. Parts and
the page read typed values from it and never name the domain themselves.

```ts
// list-page/content.ts
import type { ListContent } from "./parts/types";
export const contentIn = (f: Format): ListContent<Order> => ({
  entity: { one: f.text({ en: "order", ko: "주문" }), many: f.text({ en: "orders", ko: "주문" }) },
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

Targets are relative to the project's first `preview.pages` folder (`src/pages` by default, `src/screens` in Next.js, where every file under `src/pages` is a route):

| File type | Installs to |
| --- | --- |
| `registry:page` | `src/pages/<target>` |
| `registry:theme` | `pottery/themes/<target>`; `add` also writes `pottery/themes.css` and its import |
| `registry:component` | `src/pages/<target>` (so `src/pages/list-page/parts/ListDetail.tsx`, and `src/pages/shared/parts/ListToolbar.tsx` for a shared part) |
| `registry:example` | `src/pages/<target>` |

`registryDependencies` install as components do. `pottery.lock` records a template like a component
(name, version, file hashes), so `modified` works the same way.

When a new version ships a part at another path, `add` leaves the old file on disk. If the team edited it, the
update is held and the message names the new path, since the edit has to be carried over; `--overwrite` updates
and still keeps the edited file. Keep a moved part's file name, which is how `add` finds where it went.

## template.md

Sections, in this order (the Korean copy has the same sections and the same number of rows in every table):

1. `# <Title>` and one line: the question this page answers.
2. `## Use when`: the requests it fits, as bullets.
3. `## Not for`: requests it does not fit, each with what to do instead (another template, or
   `no template` and what the page is made of).
4. `## Frame`: what `PageShell` supplies here (width, header, filters row, sidebar or not) and where each state
   shows. A page may change it when its content asks for another layout.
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
  width="default"                      // "default" | "narrow" | "md" | "lg" | "wide" | "full": the content's max width
  spacing="page"                       // "page" | "none": "none" leaves the vertical spacing to the sections
>
  <Section>…</Section>                 // children are the page's sections
</PageShell>
```

`PageShell` owns the header, the filters row, the content width, the gutters and the space between
sections; with `spacing="none"` the sections own their spacing. A page that needs another layout is its own `<main>`. `width` maps to the container tokens (`default` is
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

It never fetches: the page passes `q.state` to whatever loads its data. An app with a client-side router passes
`router: { search, replace }`, so its links and Back change the list too (`TableQueryRouter` has the React Router
and Next.js forms).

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

## Batch 3: the components the next templates stand on

The next templates (`members-page`, `form-wizard`, `billing-page`, `auth-page`) need these first. The design,
its reasons and what was left out are in `docs/plans/archive/템플릿 3차 묶음 설계안.md`; this section and the next are
what the work is built against. The props below are the contract; a component may add props, never rename or
drop these.

Three of the four are extensions, and an extension only adds: a page that passes none of the new props renders
exactly as it does today, so the existing stories and tests stay as they are. Each extension adds its new
states to spec.md and spec.ko.md with a story each, and `stepper` and `meter` keep passing the beta gates.

**Stepper, a step that needs another look** (`stepper`, extended; stays beta).

```tsx
<Stepper
  steps={[{ label: "Business details", state: "error" }, "Payout account", "Schedule", "Review"]}
  current={3}
  onStepSelect={(index) => goTo(index)}   // finished steps become buttons
  labels={{ complete: "Completed", error: "Needs attention" }}
/>
```

- `steps: (string | { label: string; state?: "error" })[]`. A string is a step as today. Complete, current and
  upcoming still come from `current`.
- `state: "error"` counts only on a step before `current`: a finished step holding a value to look at again.
  Its circle shows an exclamation mark in place of the check, and `labels.error` ("Needs attention") is part of
  the step's visible text, so the state is never colour alone. On `current` or a later step it is ignored.
- `onStepSelect?: (index: number) => void`. With it, every step before `current` is a button named by the step
  that calls it; `current` and later steps are never buttons. Without it Stepper holds no focusable element, as
  today.
- New states: `error` → `StepError`, `selectable` → `Selectable`. With `onStepSelect` the component is
  interactive and gets a keyboard test (Tab reaches a finished step, Enter and Space call `onStepSelect`).
- The spec's "Stepper only shows progress: steps are not links or buttons" becomes: it shows progress by
  default, and with `onStepSelect` people can go back to a finished step. Still 3–5 steps.

**Meter, amounts and a limit** (`meter`, extended; stays beta).

```tsx
<Meter
  label="Messages sent" value={8200} max={10000}
  valueLabel={(value, max) => `${count(value)} / ${count(max)}`}   // shown where the percentage is, and read as aria-valuetext
  warnAt={0.8}                                                       // from this share of the range: near; past max: over
  labels={{ near: "Close to the limit", over: "Over the limit" }}
/>
```

- `valueLabel?: (value: number, max: number) => string`. Its text replaces the percentage beside the label and
  is the meter's `aria-valuetext`. Without it the percentage shows, as today.
- `warnAt?: number`, a share of the range from 0 to 1. With it the meter has a status: `over` when `value` is
  above `max`, `near` when `(value - min) / (max - min)` is at least `warnAt`, none below. Without `warnAt` there
  is no status and one look, as today.
- A status shows as words after the value (`labels.near`, `labels.over`) and as the fill's colour (a
  `color.warning` and a `color.danger` token the spec names, each with 3:1 against the track), and sets
  `data-status` on the root. The words are always there, so it is never colour alone. Past `max` the bar stays
  full.
- New states: `near` → `NearLimit`, `over` → `OverLimit`, plus a story with `valueLabel`.
- Meter says how close; what happens at the limit (billed per message, blocked) is the page's sentence.
- The spec's "The meter has a single look: it doesn't turn a warning color near the maximum" becomes true only
  without `warnAt`.

**PasswordField** (`password-field`, new; experimental).

```tsx
<PasswordField
  value={password} onChange={setPassword}
  autoComplete="current-password"          // or "new-password"; required, password managers go by it
  rules={[{ id: "length", label: "At least 12 characters", test: (value) => value.length >= 12 }]}
  labels={{ show: "Show password", capsLock: "Caps Lock is on", met: "Met", unmet: "Not yet" }}
/>
```

- `value: string`, `onChange: (value: string) => void`, `autoComplete: "current-password" | "new-password"`
  (required). `id`, `name`, `required`, `disabled`, `aria-invalid` and `aria-describedby` go to the input, and
  it sits in a Field like Input.
- The reveal control is a toggle button after the input, in the tab order: `aria-pressed` says whether the
  characters show, and its name (`labels.show`) does not change. Pressing it keeps focus where it is.
  `revealable={false}` leaves it out.
- `rules?: { id: string; label: string; test: (value: string) => boolean }[]`: a list under the field, shown
  before anything is typed and tied to the input (`aria-describedby`). Each rule says in words whether it is met
  (`labels.met`, `labels.unmet`) beside its mark. The list never blocks typing and never sets `aria-invalid`:
  the page decides when a value is wrong, on blur or on submit.
- While the input has focus and Caps Lock is on, `labels.capsLock` shows under it in a status region.
- It never trims the value, blocks pasting or guesses strength. There is no second "confirm" input: the reveal
  control is how people check what they typed.
- States: `default`, `filled`, `revealed`, `caps-lock`, `rules` (none, some and all met), `invalid`, `disabled`,
  `focus-visible`. A keyboard test covers the reveal control.

**PageShell, narrow** (`page-shell`, extended; stays experimental): `width="narrow"`.

```tsx
<PageShell title="Sign in" width="narrow">…</PageShell>
```

- The header and the content share one centred column of `container.sm` (640px): `max-w-(--container-sm)` in
  the component's `WIDTH` map. No new token.
- For a page that is one short form with nothing beside it. A narrow page passes no `sidebar` and no
  `filters`.
- Variant `width-narrow` → `WidthNarrow`.
- No slot for a logo: a template is content only, and the logo, the background and the viewport belong to the
  product's layout.

**Used as they are.** `input-otp` (`onValueComplete`, `autoComplete="one-time-code"`; resending is the page's),
`MultiValueInput` from `search-panel` (the page checks each value and passes `aria-invalid`), `table`,
`data-table`, `dialog`, `alert-dialog`, `avatar`, `description-list`, `masked-value`,
`business-number-field` and `@/lib/format`.

**Not components in this batch.** A role-by-permission table, an invite dialog, plan cards and a resend timer
are parts of their templates. There is no `permission-table`, `invite-dialog`, `usage-meter` or radio card.

## Batch 3: the templates

| Template | The question | Example domain | Surface |
| --- | --- | --- | --- |
| `members-page` | Who is in this workspace, and what can each of them do? | The people of an academy's workspace (director, instructors, front desk) | `app` |
| `form-wizard` | How do I get through this setup, one step at a time? | Setting up payouts: business details, payout account, schedule, review | `app` |
| `billing-page` | What plan are we on, how much of it have we used, and what have we been charged? | A notification-sending service's subscription (messages sent, seats, storage) | `app` |
| `auth-page` | How do I get in, and how do I get back in when I can't? | None; a made-up product name (Harbor) | `marketing` |

Each declares `meta.template.surface` as in the table. The stories, `## Context` rows, `notFor`, keywords and
sample terms of each are in the design document (§2.1 to §2.4); what follows fixes the names other work
depends on. A part marked "shared" is imported by path from `shared/parts`.

Every service a page calls is a prop that returns a promise. A promise that rejects means the service could
not be reached, and the page says so and keeps what was typed; a refusal the service decided is a resolved
value, as below. None of the four templates fetches, stores a session or talks to a provider.

**`members-page`** (`MembersPage`). `PageShell`, default width; "Invite" is the header's one action. Tabs for
members, pending invitations and (with `RoleTable`) roles, each with its count.

| Part | Role |
| --- | --- |
| `MemberTable`, `RoleControl`, `InviteDialog`, `PendingInvites`, `RemoveMember` | required |
| `ListEmpty`, `ListError` (shared) | required |
| `ListToolbar` (shared), `RoleTable`, `SeatUsage` | optional |
| `MemberContact` (a phone number behind `MaskedValue`; Korean example only) | example |

```ts
invite(request: { emails: string[]; role: string }): Promise<{
  results: { email: string; outcome: "sent" | "already-member" | "already-invited" | "no-seat" | "failed"; reason?: string }[];
}>;
changeRole(memberId: string, role: string): Promise<void>;
removeMember(memberId: string): Promise<void>;
resendInvite(inviteId: string): Promise<void>;
revokeInvite(inviteId: string): Promise<void>;
```

`content.guard` names the role that must keep at least one member. The page works out from the rows who is the
last one and blocks changing or removing them, saying why and what to do first; the service may still refuse.
Rows carry contacts masked. `revealContact(memberId): Promise<string | null>` is where the server checks permission, logs
access and answers the full value, or `null` to refuse; without it contacts stay masked.
`onManageSeats()` opens the product’s billing screen. Pass `now` to anchor activity and invitation expiry to a fixed time.

Must ship: `PendingInvites`, `InvitePartial`, `LastAdminBlocked`.

**`form-wizard`** (`FormWizard`). `PageShell` with `width="md"`, one column. Three to five steps; the last is a review, not input.

| Part | Role |
| --- | --- |
| `WizardSteps` (Stepper), `StepForm`, `StepBar`, `ReviewStep` | required |
| `SaveError`, `DiscardChanges` (shared) | required |
| `ResumeNotice`, `WizardDone`, `SettingsLoading` (shared), `ListError` (shared) | optional |
| `BusinessIdentity` (`BusinessNumberField` with `onVerify`; Korean example only) | example |

`StepForm` renders a step with `FormSection`, `FormFields` and `validate`, shared with `form-page`; `content.steps`
holds each step's sections in the shape of `form-page`'s `sections`.

```ts
saveStep?(step: string, values: Values): Promise<void | { errors: Record<string, string> }>;   // with it, each Next saves and a draft can be resumed
submit(values: Values): Promise<void | { errors: Record<string, string> }>;                    // errors by field name; the page finds each field's step
draft?: { values: Partial<Values>; step: string; savedAt: Date };
```

Use `status` and `onRetry` while loading a saved draft. The product handles navigation with `onCancel`,
`onSaveLater` after saving a draft, and `onDone(values)` after submission. Pass `searchAddress` for an address
field and `verifyBusiness` for the Korean example’s business lookup.

Must ship: `EarlierStepError`, `Resumed`, `SaveDraft`.

**`billing-page`** (`BillingPage`). `PageShell` with `width="lg"`. In this order: what needs doing, how things
stand, the record.

| Part | Role |
| --- | --- |
| `BillingNotice`, `CurrentPlan`, `UsageMeters`, `InvoiceTable`, `BillingLoading` | required |
| `ListError` (shared) | required |
| `PaymentMethod`, `PlanOptions` | optional |
| `TaxDetails` (tax-invoice details with a business number; Korean example only) | example |

```ts
retryPayment?(invoiceId: string): Promise<void>;
changePlan?(planId: string): Promise<void>;
resumePlan?(): Promise<void>;
onUpdatePaymentMethod?(): void;   // leads to the payment provider's own screen; the page never takes card details
```

`content.currency` is required context: a billing page never inherits the example's currency or tax wording.
Must ship: `NearLimit`, `PaymentFailed`, `PaymentRecovered`.

**`auth-page`** (`AuthPage`). `PageShell` with `width="narrow"`. One template with a `kind`, as `status-page`
has: `"sign-in"`, `"forgot-password"`, `"reset-password"`, `"verify-code"`. Sign-up, accepting an invitation,
enrolling a second step, passkeys and identity checks by carrier are out. It does not authenticate: the product
passes the functions below and owns tokens, sessions and where people go next. No other template imports its
parts.

| Part | Role |
| --- | --- |
| `SignInForm`, `ForgotForm`, `ResetForm`, `CodeForm`, `AuthNotice`, `AuthLinks` | required |
| `ProviderButtons` (SSO and social sign-in; text only, the product's own list and icons) | optional |

```ts
signIn(credentials: { identifier: string; password: string }): Promise<
  { status: "ok" } | { status: "needs-code" } | { status: "invalid" } | { status: "locked"; until?: Date } | { status: "rate-limited"; until?: Date }
>;
requestReset(identifier: string): Promise<{ status: "sent" } | { status: "rate-limited"; until?: Date }>;
setPassword(password: string): Promise<{ status: "ok" } | { status: "expired" } | { status: "rejected"; rule?: string }>;
verifyCode(code: string): Promise<
  { status: "ok" } | { status: "invalid"; attemptsLeft?: number } | { status: "expired" } | { status: "locked"; until?: Date }
>;
resendCode(): Promise<{ status: "sent"; retryAfter: number } | { status: "rate-limited"; until?: Date }>;   // retryAfter in seconds
reason?: "session-expired" | "signed-out" | "password-changed";   // why people are on sign-in, for AuthNotice
link?: "valid" | "expired";                                        // for reset-password
```

`requestReset` has no "no such account" result, and the page's sentence after it is the same either way; the
`invalid` sentence of `signIn` does not say which of the two values was wrong. `content.passwordRules` is
required context, so the page's rules are the server's. Must ship: `SignInWrong`, `SignInLocked`,
`ResetExpiredLink`, `VerifyResend`.

**Korean parts.** `MemberContact`, `BusinessIdentity`, `TaxDetails` and the Korean sign-in providers in
`ProviderButtons` come from `f.text({ en: [], ko: […] })` in `content.ts` and render only in the Korean
stories; each template has a test that the English page renders none of them. No provider's name is in the
code, and no brand's logo or colour ships.

**The shipped templates point here.** When the batch is merged, the `notFor` of `list-page`, `detail-page`,
`form-page`, `settings-page`, `status-page` and `dashboard-overview` name the new templates where they now
name `page-shell` (design document §6.3). Only the merge does this, since two templates' work would otherwise
edit the same file.

**Evals.** Tasks 17 to 22 are this batch's (12 to 16 measure effects): 17 a shop's operations team (fits
`members-page`), 18 customers by tier (does not), 19 setting up a courier (fits `form-wizard`), 20 unpaid
invoices for finance (does not fit `billing-page`), 21 an operator's sign-in (fits `auth-page`), 22 asking for
the password again before a refund (does not).

## Batch 4: the landing pages

| Template | The question | Example domain | Lead |
| --- | --- | --- | --- |
| `landing-output` | What would this product hand me, and why should I believe it? | A bakery's nightly work sheet | The product's own output, no canvas |
| `landing-moment` | When do I have to act, and what happens if I don't? | A tide alert | `FlowField` cut to the curve |
| `landing-event` | Is this worth a day of mine, and what do I need to know to come? | A one-day print workshop | `Overprint` |
| `landing-demo` | What does it do when I try it, and where does it stop? | A noise filter for calls | `LineWaves` driven by a slider |

All four declare `surface: "marketing"`. They are pages people arrive at, so they use `LandingFrame`
(`shared/parts/LandingFrame.tsx`) instead of `PageShell`: a header over the first screen, the sections, a closing that
repeats the hero's action, and a footer. The header and the closing are drawn only when the content has `brand` or `nav`
and `closing`: a page that opens or ends its own way leaves them out and keeps the page theme, scheme and popups. The page's `content` extends `LandingContent` (`shared/parts/landing.ts`).

- `content.theme.colors` sets color tokens on the page's root element, so components and effects inside it follow and
  the rest of the product does not. Components take no color props for it. A product whose theme already has these
  colors leaves it out. `content.theme.scheme` holds a light or dark scheme.
- Actions are links. A landing template fetches nothing and submits nothing.
- The first screen's text is in the HTML from the start; only sections below it use `ScrollReveal`.
- Each page has one lead picture, and at most one T2 layer in view. Stories are tagged `immersive`.

## Working on templates in parallel

Several branches build on this contract at once. To merge cleanly:

- Do not commit generated output: `design-system/registry/**` and `examples/**` copies are rebuilt once,
  when the branches are merged.
- Edit only your own template's or component's folder. A part in `shared/parts/` is read, not changed: wrap it
  in your own template, and leave a note for the merge about what it lacked.
- A component whose contract here turns out to be short of what a template needs is changed in this file
  first, not in the template's branch.
- New user-facing strings need English and Korean, as everywhere in the repository.
- A part that two templates need is written once: move it to `shared/parts/` when the second one needs it, and
  list it in both. Never import it from another template's folder.
