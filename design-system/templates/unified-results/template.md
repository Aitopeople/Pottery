# Search results

Where can I find a project, document or task across my workspace?

## Use when

- People know a phrase but may not know which collection holds it.
- Each match needs a location and a way to open the source.

## Not for

- To filter records of one kind and compare columns, use `list-page`.
- To recognize a project by its cover, use `card-grid`.

## Frame

Separate repeated matches by icon, title and spacing. When the field or list is narrower than 14rem, hide its decorative icons to leave room for text.

`PageShell` keeps the query and type buttons above a single list. Counts reflect the query across all types, even when one type is selected.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `SearchMatches` | required | Type, path, title, summary and open action | Two records can have the same title in different places. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Scope | `title` | Search workspace | yes |
| Search hint | `placeholder` | Search | yes |
| Search label, defaults to the hint | `searchLabel` | Search all types | no |
| Result types | `kinds` | Projects, documents and tasks | yes |
| Ordered records | `records` | Design week and related material | yes |

## Composition

- Adapt `content.ts`. `contentIn(f)` writes it in the reader's language; a product with one language can write plain strings.
- Use a nonempty unique type ID and a stable ID within each type. Supply only records the user may read. All words must occur somewhere in the title, path or summary.
- Pass `onOpen(record)` for navigation. The host then owns focus on return. Without it the dialog closes back to the trigger.
- For shareable, non-sensitive searches, enable `syncUrl` to replace `q` and `kind` in the current history entry. Leave it off for private queries or when a router manages those keys.
- Pass `status` and `onRetry` from the loader. Clear only the type if another type has results. Clear the query too when no type matches.

## States

| State | Story |
| --- | --- |
| Browse | `Default` |
| Searching | `Loading` |
| Request failed | `ErrorRetry` |
| Retry succeeds | `Recovered` |
| Empty collection | `EmptyFirstUse` |
| No matches | `NoResults` |
| No matches in type | `EmptyType` |
| Long titles and paths | `LongText` |
