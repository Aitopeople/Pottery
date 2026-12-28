# Number roll

A number whose digits roll to the new value when it changes: a KPI that updates, a price as a plan is picked,
a counter. Only the digits that changed move, and only when the value changes.

Prefer a break after a thousands separator when space is tight. Digits can wrap inside a group if the group itself cannot fit.
Expose the full formatted value once. Check a long amount before and after an update at 200% browser zoom and separately at 320px, 360px and near the wrap point.

## How it works

The value is written as text first, the way `@/lib/format` writes it: grouped digits (`1,234,567`), compact
(`1234.57만`, `1.2M`), money (`1,234,567원`, `₩1,234,567`) or your own function. Each digit of that text is a
window one line tall (`1lh`, `overflow: clip`) over a column of 0–9; the column moves by tenths of its height
with `spring.gentle`. Separators, units and signs (`,`, `.`, `만`, `억`, `원`, `₩`, `M`, `%`, `-`) sit still.

- **Still on the first render.** The columns start at their digits (`initial={false}`); the server HTML
  is the value.
- **Only what changed.** Characters are keyed from the right, so the ones stay the ones when the number grows
  a digit, and a digit that did not change does not move.
- **Read as one value.** The text is one `sr-only` copy; the columns are `aria-hidden`, so nothing reads
  "0 1 2 3 4 5 6 7 8 9". With `live="polite"` the copy is a live region.
- **No jitter.** `tabular-nums`: every digit has the same width, so the number does not shift as it rolls.
- The two CSS rules are one `<style>` that React hoists into `<head>` once, however many numbers the page has.

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `value` | number | | The number. A change rolls the digits that changed |
| `format` | `number`, `compact`, `money`, `(value, locale) => string` | `number` | How to write it |
| `locale` | `en`, `ko` | the PotteryProvider's or the page's | The language to write it in |
| `currency` | ISO code | `KRW` | For `format="money"` |
| `live` | `off`, `polite` | `off` | Announce changes to screen readers |
| `className`, … | | | Everything a `span` takes. It inherits the font, size and colour around it |

## Behaviour

| Condition | What happens |
| --- | --- |
| First render, server render | The value, still |
| The value changes | The changed digits roll to the new value; the screen reader copy changes at once |
| The value changes again mid-roll | The columns turn toward the newest value from where they are |
| The number of digits changes | New digits appear in place; the others keep their columns |
| Reduced motion (system or `data-motion="reduce"`) | The new value is there at once |

## Use it

- On a number that changes while it is looked at, because of something the reader did or a live update:
  a dashboard KPI, a total as items are picked, a price as a plan or a period changes.
- In app screens as well as marketing pages: it is state-change motion (M1).

## When not to use

- On a number that only counts up from zero when the page loads: that is motion for its own sake, and the
  reader waits for the real value.
- On numbers that change several times a second (a timer, a live price feed): use plain text with
  `tabular-nums`.
- In table cells and long lists: dozens of rolling columns at once are noise, and a table is scanned, not
  watched.
- On dates, times, phone numbers or codes: they are not quantities, and a roll suggests one.
- With `live="polite"` on a number that changes often: every change is announced.

## Metadata

`surface: app`, `weight: light`, `loops: false`, `needs: ["motion"]`. Depends on `motion-config`.
