# Status page

Why can't I see this page, and where do I go?

## Use when

- An address leads nowhere: a mistyped link, a moved or deleted page (404).
- A signed-in person is not allowed to see a page (403).
- The server failed to answer, and the person did nothing wrong (500).
- The product is down for planned maintenance, with or without a known end.

## Not for

- One record that is missing or off limits on a page that otherwise works: `detail-page`, whose own states reuse `StatusActions` with words about that record.
- One section that failed while the rest of the page loaded: `PageShell` with an Alert and Try again in that section (`ListError` in `list-page`); the rest of the page stays usable.
- An empty list, with nothing made yet or nothing matching: `list-page`, whose empty states say what to do next.
- A save or a submit that failed: `form-page`; the input stays and the error says how to fix it.
- Signing in, or a session that expired: `auth-page`; a 403 is for someone signed in who is still not allowed.
- A public page of service uptime and incident history: `PageShell` alone; it is a page of its own news, not a way out.

## Frame

Group the message and next action with alignment and space. Leave the surrounding area open.

Use `PageShell width="narrow"` without filters or a sidebar. Keep the way back close to the message.

- Header: the h1 says what happened in plain words, without the code ("We can't find this page"); the line under it says why, as far as the product knows, and that it is not the person's fault when it is not. No header actions.
- Content, in order: `StatusActions` (the ways out), then `StatusReference` for 404, 403 and 500, or `MaintenanceWindow` for maintenance.
- Each case is a state of its own; nothing loads, so there is no loading or empty state. The browser tab's title should repeat the h1.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `StatusActions` | Required | The ways out: the most useful as the one primary button, two or three in all, home always among them | A page that cannot be shown must still lead somewhere; a dead end is the one thing this page must never be |
| `StatusReference` | Optional | Under "For support": the code, a reference and the time of a failure, and the address that was asked for | Support can find the failure without asking what happened; the code is here, quiet, instead of in the h1 where it means nothing to most people |
| `MaintenanceWindow` | Optional | When maintenance started, and when the product expects to be back or that nobody knows yet | People plan around a known end; an unknown one said plainly is trusted more than a guess that slips |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Where anyone can start again: the product's home, and what it is called | `home` | "Go to Home", the root address | Yes |
| Who grants access, and how to ask (a request page or an address) | `access` | "Ask a workspace admin", a request page | No |
| Where people get help and report a failure | `support` | "Contact support", the support page | No |
| Where outage and maintenance news is posted | `statusUpdates` | "See service status", status.example.com | No |
| What each case says, when the product's voice or the cause it knows differs | `kinds` | A database upgrade as the reason for maintenance; plain words for 404, 403 and 500 | No |

## Composition

- **Adapt `content.ts`, not the parts.** Where home is, who grants access, where support and outage news live, and how each case is worded are in `content.ts`. `contentIn(f)` returns it in the reader's language; a product with one language can write plain strings. A link the brief does not give is left out (the page still offers home), never kept from the example.

- **Say what happened, then why, then where to go,** in that order and in plain words. The code goes under "For support", not in the h1: "404" answers nobody's question.
- **Never blame the person.** A server error says it is not their doing; a 404 says the address may be wrong without saying they typed it wrong.
- **One primary way out, chosen by the case:** home for a 404, asking for access for a 403 (home when nobody grants it), Try again for a 500 and maintenance. Two or three ways in all; more makes people read instead of leave.
- **Home is in every case** except maintenance, where the whole product is down and home would lead back here; there, Try again and the status page are the ways out.
- **Places are links, retrying is a button.** A way out that goes elsewhere is an `<a href>` (styled as a button, so it reads as the page's action); one that acts here is a `<button>`.
- **Only what is known.** A reference, a time or an end of maintenance the server did not give is left out or said to be unknown, never made up.
- **A 403 does not say whether the page exists** beyond what the person may know; a page whose existence is secret answers 404 instead.
- **Keep the product's frame when you can.** Inside the app shell, keep its navigation around this page; for maintenance or a failure of the shell itself, render this page alone.

## States

| State | Story |
| --- | --- |
| Not found (404): home first, then back; the code and the address | `NotFound` |
| Forbidden (403): ask for access first, home beside it | `Forbidden` |
| Forbidden with only home known: home alone, still no dead end | `HomeOnly` |
| Server error (500): Try again first; code, reference and time for support | `ServerError` |
| Maintenance with a known end: started and expected back, the status page | `Maintenance` |
| Maintenance with an unknown end: said plainly | `MaintenanceOpenEnded` |
| Long details: a deep link with a query and a long reference wrap | `LongText` |
