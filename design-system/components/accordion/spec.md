# Accordion

A list of sections whose headings expand and collapse their content.

## Caller decisions

Name each section and decide whether several may stay open. Use Collapsible for one optional region.

## Usage

- Use for content people scan and expand only as needed, such as FAQs or optional settings groups.
- Don't hide information that must always be visible: show it on the page instead.
- For a single region that expands and collapses, use Collapsible. To switch between views of the same subject, use Tabs.
- Write each trigger as a question or a short label that says what the panel holds.

## Variants

- `single` — the default: opening one item closes the open one → `Default`
- `multiple` — `multiple` on Accordion; several items can be open at once

## Narrow screens

Wrap a long trigger without shrinking its indicator. Check focus after the tallest section closes.

## States

- `default` — at rest; items listed in `defaultValue` (or `value`) start open → `Default`
- `closed` — every item closed; closed panels are unmounted unless `keepMounted` or `hiddenUntilFound` is set
- `open` — the panel shows and the chevron turns 180° (`data-panel-open` on the trigger) → `Default`
- `disabled` — `disabled` on Accordion or AccordionItem; the trigger renders `data-disabled` at 50% opacity, ignores presses and leaves the tab order
- `focus-visible` — focus ring on the trigger after keyboard focus → `FocusVisible`
- Hover has no style of its own; pointer and keyboard both toggle the same trigger.

## Motion

- AccordionContent opens from height 0 to `--accordion-panel-height` over `transition-duration.normal` with `ease.out` and closes faster, over `transition-duration.fast`; the icon turns over `transition-duration.normal`.
- The height change stays under reduced motion: it reveals content in place rather than moving anything across the screen.

## Accessibility

- Role: each AccordionTrigger is a native `<button>` inside a heading, `<h3>` by default (Base UI Accordion.Header), with `aria-expanded` (and `aria-controls` while open). Each panel has `role="region"` labelled by its trigger.
- Keyboard: `Tab` moves between triggers (each is its own tab stop); `Enter` and `Space` toggle the focused item. Base UI 1.9 follows the updated APG pattern, so arrow keys do not move between triggers.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only. Focus stays on the trigger when its panel opens or closes.
- Name: the trigger text. AccordionTrigger sits in an `<h3>` by default; set `headingLevel` (2–6) to fit the page outline.
- `hiddenUntilFound` keeps closed panels in the DOM so the browser's find-in-page can open them.

## Spacing

- Triggers have `spacing.md` above and below the label and `spacing.sm` between the label and the chevron.
- Panel content ends with `spacing.md` of bottom padding.
- Items are separated by a `color.line.default` divider, with the same line above the first item and below the last.

```pottery-rules
{
  "AccordionTrigger": { "padding": "spacing.md", "gap": "spacing.sm" },
  "AccordionContent": { "padding": "spacing.md" }
}
```

Trigger accepts a custom indicator or null. Trigger and Content accept unstyled. Content exposes panel and inner via classNames.
