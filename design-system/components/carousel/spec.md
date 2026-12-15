# Carousel

Slides of equal weight that people browse horizontally, one at a time.

## Caller decisions

Choose slides, order, labels and navigation. Prefer a visible list for information people compare at once.

## Usage

- Use only for browsing content of equal weight, such as notices or product images.
- Put important information on the first slide: many people never move past it.
- Don't auto-advance. Carousel has no autoplay, and none should be added around it.
- When every item matters, show them all in a list or grid instead. For steps in order, use Stepper; for views of one subject, use Tabs.

## Variants

- `loop` — `loop` on Carousel; the controls wrap from the last slide to the first, so neither is ever disabled

## Narrow screens

Keep navigation within reach without requiring a swipe. Vertical page scrolling must still start on a slide.

## States

- `default` — the first slide shows; the previous button is disabled until there is a slide to go back to, and the next button is disabled at the last slide → `Default`
- Swiping and dragging move between slides too; they are pointer interactions, so they have no story.

## Accessibility

- Role: a region with `aria-roledescription="carousel"`; pass `aria-label` to name it. Each CarouselItem is `role="group"` with `aria-roledescription="slide"`; give it an `aria-label` such as "1 / 3".
- Controls: two secondary `sm` Buttons labelled "Previous slide" and "Next slide", with inline SVG arrows hidden from screen readers.
- Built-in text: English by default ("Previous slide", "Next slide"). To show it in another language, pass `labels` with only the entries to change, for example `labels={{ previous: "이전", next: "다음" }}`.
- Keyboard: `Tab` reaches the previous and next buttons; `Enter` and `Space` scroll by one slide. There is no arrow-key navigation on the slides.
- Focus: the buttons keep focus when they become disabled at either end (`focusableWhenDisabled`, `aria-disabled`), so keyboard users aren't dropped to the page. Button's `color.focus` ring shows on `:focus-visible`.
- Slides scrolled out of view are `inert`: their links and buttons leave the tab order and screen readers skip them. Until Embla has measured which slides are in view, every slide stays reachable.

## Spacing

- Slides are separated by a `spacing.md` gutter (CarouselItem's left padding, offset by the track).
- The controls sit `spacing.sm` below the slides, right-aligned, with `spacing.xs` between them.

```pottery-rules
{
  "CarouselItem": { "padding": "spacing.md" }
}
```
