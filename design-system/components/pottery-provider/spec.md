# Pottery Provider

Sets the language and time zone of the components inside, so the server and the browser write the same text.

## Caller decisions

Decide the reader's language and the zone moments are shown in: the product's, or the reader's from their account.

## Usage

Set `locale` and `timeZone` for matching server and browser output. A nested provider changes only the supplied fields. Outside previews, changing the document language refreshes controls without an explicit locale.

- Put one at the root of the app: `<PotteryProvider locale="ko" timeZone="Asia/Seoul">`. A server cannot see the page's `lang` or the reader's clock, so an app rendered on a server needs it for money, dates and built-in text to match from the first paint.
- Without it, components follow the page's `lang` and the browser's zone. A server writes English and UTC, and the browser switches after hydration.
- In your own components take `useFormat()`: `f.money(48200000)`, `f.dateTime(order.paidAt)`, `f.text({ en: "Save", ko: "저장" })`. `date`, `dateTime`, `relative` and `range` show a moment in the time zone. `day` and `days` write a calendar date, such as a DatePicker's value, and never move it.
- Outside React take the same object from `createFormat({ locale, timeZone })` in `@/lib/format`.
- A nested provider changes only what it is given: a branch's page in that branch's zone.
- It does not set the page's `lang` or translate your own text. Set `lang` too, and keep product text in your translation library. For writing direction use Direction.
- In Pottery's preview the dashboard's language wins over `locale`.

## Variants

- `seoul` — `timeZone="Asia/Seoul"`: a payment at 16:30 UTC falls on the next day → `Seoul`
- `new-york` — the same payment in New York → `NewYork`

## Narrow screens

It adds no element and no layout.

## States

- `default` — the language and zone it is given → `Seoul`
- PotteryProvider has no interactive states.

## Accessibility

- Role: none; it renders no element.
- Screen readers choose a voice from `lang`, so the page's `lang` must match `locale`.
- Keyboard and focus: none.

## Spacing

- PotteryProvider adds no spacing.

```pottery-rules
{}
```
