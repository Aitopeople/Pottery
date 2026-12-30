# Carousel

Slides of equal weight that people browse horizontally, one at a time.

## Caller decisions

Pass Embla options and replace controls independently. The index refers to a snap point. Keep navigation accessible for the chosen slide layout.

Choose slides, order, labels and navigation. Prefer a visible list for information people compare at once.

## Usage

- Use for browsing content of equal weight, such as notices or product images.
- Put important information on the first slide: many people never move past it.
- The default is manual. For timed playback supply pause and restart controls and respect reduced motion.
- When every item matters, show them all in a list or grid instead. For steps in order, use Stepper; for views of one subject, use Tabs.

## Variants

- `loop` — `loop` on Carousel; the controls wrap from the last slide to the first, so neither is ever disabled

## Narrow screens

Keep navigation within reach without requiring a swipe. Vertical page scrolling must still start on a slide. In a right-to-left page the order, the drag direction and the arrows are mirrored.

## States

- `default` — the first slide shows; the previous button is disabled until there is a slide to go back to, and the next button is disabled at the last slide → `Default`
- Swiping and dragging move between slides too; they are pointer interactions, so they have no story.

## Motion

- The buttons slide to the next slide. Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) it shows at once.

## Accessibility

- Role: a region with `aria-roledescription` "carousel" ("캐러셀" on a Korean page); pass `aria-label` to name it. Each CarouselItem is `role="group"` with `aria-roledescription` "slide" ("슬라이드"); give it an `aria-label` such as "1 / 3".
- Controls: two secondary `sm` Buttons labelled "Previous slide" and "Next slide", with inline SVG arrows hidden from screen readers.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Previous slide", "Next slide"). Pass `labels` with only the entries to change.
- Keyboard: `Tab` reaches the previous and next buttons; `Enter` and `Space` scroll by one slide. There is no arrow-key navigation on the slides.
- Focus: the buttons keep focus when they become disabled at either end (`focusableWhenDisabled`, `aria-disabled`), so keyboard users aren't dropped to the page. Button's `color.focus` ring shows on `:focus-visible`.
- Slides scrolled out of view are `inert`: their links and buttons leave the tab order and screen readers skip them. Until Embla has measured which slides are in view, every slide stays reachable.

## Spacing

- Slides are separated by a `spacing.md` gutter (CarouselItem's start padding, offset by the track).
- The controls sit `spacing.sm` below the slides, aligned to the end, with `spacing.xs` between them.

```pottery-rules
{
  "CarouselItem": { "padding": "spacing.md" }
}
```
