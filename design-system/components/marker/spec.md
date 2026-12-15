# Marker

A citation number inside an agent's answer that links to its source.

## Caller decisions

Choose the citation order, source name and destination. Use a regular link for standalone navigation.

## Usage

- Attach the evidence for an agent answer as a number at the end of the sentence it supports. Numbers follow the order of the source list.
- Always pass `href` (the source, or its entry in the source list) and `title` (the source's name).
- Don't use it for counts or statuses: use Badge. Don't use it for an ordinary inline link: use a text link.

## Variants

None. One look: a small `color.primary.subtle` pill with the number in `color.primary.fg`.

## Narrow screens

Keep the marker close to its sentence. Ensure adjacent citations can be reached independently by keyboard and touch.

## States

- `default` — inline in a sentence → `InText`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- Hover fills the pill with `color.primary` and turns the number `color.on-primary`; it is a pointer interaction, so it has no story.

## Accessibility

- Role: a native `<a>`, so a link when `href` is set. Without `href` it is neither a link nor focusable.
- Keyboard: `Tab` reaches each marker in reading order; `Enter` follows the link. (`Space` does not: it is a link, not a button.)
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Name: built in as `Source {index}: {title}` (or `Source {index}` without `title`), so a screen reader hears more than a bare number. The visible number stays part of the name. `title` also shows as the native tooltip.
- Built-in text: the name is English by default ("Source 1: <title>"); pass `aria-label` in your product's language, for example `aria-label="출처 1: 물류센터 출고 기록"`, keeping the number in it.
- `autoFocus` focuses the marker on mount; Marker does it itself, since React only auto-focuses form controls.

## Spacing

- Citation links have a minimum width and height of `spacing.lg` (24px by default).
- `spacing.3xs` horizontal margin from the surrounding text and `spacing.3xs` horizontal padding.
- `radius.max` pill, `text.label-sm` number.

```pottery-rules
{
  "Marker": { "padding": "spacing.3xs", "margin": "spacing.3xs" }
}
```
