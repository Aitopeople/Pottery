# Detail page

What state is this record in, and what happens next?

## Use when

- People open one record to see where it stands and move it on: a member account, a request, a contract, a shipment.
- The record has states, and some moves between them are made from this page (suspend, restore, approve, close).
- People read its fields more than they edit them, and need its history to understand how it got here.

## Not for

- The people of a workspace and their roles: `members-page`.
- A list of records to search and act on: `list-page`; its rows lead here.
- Creating a record, or editing one record's fields: `form-page`; this page links to it for an edit.
- Requests waiting to be moved on, many at a time: `queue-page`; a detail page moves one record.
- Settings saved with one button: `settings-page`.
- Two records compared side by side: `PageShell` alone with two columns of `DescriptionList`; one record's page answers one record's question.
- A page that cannot be shown at all (an unknown address, maintenance): `status-page`. A record that is missing or off limits is this page's own state.

## Frame

Use headings and spacing between the field groups and the timeline.

Use `PageShell width="lg"` without filters.

- Header: the h1 names the record (a person's name, a title), never the kind of page; under it, `RecordSummary` gives the state in a Badge and the identifier. The header's actions are `TransitionActions`: only the moves open from the current state.
- Content, in order: a failed move's Alert (only after one failed), `StatusNotice` (only in a state that changes what can be done), `KeyFigures`, the `FieldSection`s, then `ActivityTimeline`.
- While loading, the h1 is the page's heading and `DetailLoading` stands where the sections will be; if loading fails, `ListError` does. A record that does not exist or may not be seen keeps the frame: the h1 and the line under it say which, and `StatusActions` leads back to the list.
- The history loads on its own: its loading and its failure show inside its card, and the rest of the page stays.
- A move that asks first opens an AlertDialog; its failure shows inside the dialog. A move done shows a toast.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `RecordSummary` | Required | Under the h1: the state as a Badge with words, and the record's identifier | The first half of the page's answer, read before anything else; the identifier is what people quote to each other |
| `TransitionActions` | Required | The moves open from the current state; a move that takes something away asks first in an AlertDialog | The second half of the answer, "what happens next", where people look for it; offering only open moves means no button that cannot work |
| `FieldSection` | Required | One group of fields in a Card: a heading and a `DescriptionList`, each value written by its kind | Every value follows the same rules (dates and money through `useFormat()`, a dash read as "Not provided", personal data masked) without being rewritten |
| `DetailLoading` | Required | The real section headings over Skeleton fields | The page keeps its shape while the record arrives, and nothing can be moved on before it is seen |
| `ListError` (shared) | Required | What failed to load and Try again, for the record or for its history | A blank page reads as an empty record; a failed history must not hide a record that loaded |
| `StatusActions` (shared) | Required | The way back to the list, when the record does not exist or may not be seen | The same ways out as the status page, in the record's words, so a missing record is never a dead end |
| `StatusNotice` | Optional | What the current state means and what it blocks (dormant, suspended, closed) | A Badge names a state; it does not say why a button is missing or what the person on the other side sees |
| `KeyFigures` | Optional | Up to six numbers about the record as Stats | The numbers people check first, before reading fields; leave it out for a record without any |
| `ActivityTimeline` | Optional | Who did what to the record, and when, newest first | How the record got to this state; often a separate service, so it loads and fails on its own |
| `PersonalValue` | Optional | A personal value masked until a permitted person reveals it, the reveal checked and logged by the product | Korean privacy rules ask for masking and a record of each view; other products leave `onReveal` out and the values are written plainly |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| What the record is, as a noun people count in both languages | `entity` | A member (회원, counted 명) | Yes |
| The states a record can be in, and what each one blocks | `statuses` | Active, dormant, suspended, withdrawn; the last three with a notice | Yes |
| The moves between states: from where to where, which take something away, and what each says before, during and after | `transitions` | Restore a dormant account; suspend (asks first) and lift a suspension | Yes |
| The fields people read, in groups, and which are personal data | `sections` | Account, contact (email and phone masked), marketing consent | Yes |
| The few numbers about the record people check first | `figures` | Purchases, total spent, points | No |
| What happens to a record that people look back on, and who does it | `activity` | Sign-ins, a support agent viewing the phone number, a tier change | No |
| Where records are found, and who may see them | `text` | The member list; the customer support team | No |
| A real record, and the longest real values | `record` | One Gold member in Seongsu | No |

## Composition

- **Adapt `content.ts`, not the parts.** The record, its states and the moves between them, its fields, numbers and history are in `content.ts`; the page and the parts only render them. `contentIn(f)` returns it in the reader's language; a product with one language can write plain strings. A state, a move or a rule about personal data the brief does not give is asked about or marked as an assumption, never kept from the example.

- **Answer the question in the header.** The h1 names the record, the line under it gives its state, and the actions say what can happen next. Everything below explains or backs them up.
- **Offer only the moves open from this state.** A button that cannot work is hidden, not disabled; a closed record has no actions, and its notice says why.
- **One primary move at most,** the one that takes nothing away. A move that takes something away (suspend, cancel, delete) is a secondary button, asks first in an AlertDialog that says what will happen and whether it can be undone, and its confirm button repeats the verb.
- **A move keeps the page honest.** While it runs, its button says so and keeps focus; if it fails, the record shows as it was and the failure says so where the person is looking; once done, a toast says so and the state, notice and actions change together.
- **Group fields by what people read together,** two to eight to a section, under a heading of two or three words: what the record is first, then how to reach it, then the rest. A long value (an address, a note) takes the whole row.
- **Write values by their kind, never as pre-formatted strings.** Dates, money and numbers go through `useFormat()`, dates in the app's time zone; a missing value is a dash read as "Not provided", never "N/A" or a blank.
- **Numbers that matter go above the fields,** in `KeyFigures`, and are not repeated in a section. A record with no such numbers drops the part.
- **Personal data is masked only where the product's rules ask,** with the reveal checked and logged by the product (`onReveal`). A refused reveal says so; the value stays hidden.
- **History goes last,** newest first, and loads on its own: when it fails, only its card says so. Show what people look back on (who changed the state, who viewed personal data), not every save.
- **Editing is another page.** This page reads; a field people change links to `form-page`, so a move made here is never mixed with an unsaved edit.

## States

| State | Story |
| --- | --- |
| Default: an active record, its one open move, numbers, fields and history | `Default` |
| Dormant: the notice, restore as the primary move | `Dormant` |
| Suspended: the notice, lifting the suspension as the move | `Suspended` |
| Closed: no actions, the notice says why | `Closed` |
| Loading: real section headings over Skeleton fields, no actions | `Loading` |
| Load failed: what failed and Try again | `LoadError` |
| Not found: the record's words, the way back to the list | `NotFound` |
| Forbidden: who may see it, the way back to the list | `Forbidden` |
| History loading while the record shows | `ActivityLoading` |
| History failed, the record stays: the card's error and Try again | `ActivityError` |
| Long values: a long name, email, address and note, a ten-digit total | `LongText` |
| Nothing optional filled in: dashes, zeros, no history yet | `Sparse` |
| Personal data revealed when allowed (flow) | `RevealPersonal` |
| A reveal refused: the value stays hidden, the refusal said (flow) | `RevealRefused` |
| A move that takes something away asks first (flow) | `ConfirmTransition` |
| A move in flight: its button says so and keeps focus (flow, a service that never answers) | `TransitionPending` |
| A move failed: the dialog says so, the record unchanged (flow, a service that fails) | `TransitionFailed` |
| A move done: a toast, the state and actions change (flow) | `TransitionDone` |
