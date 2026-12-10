# Scroll reveal

Blocks below the first screen fade and lift into place as they scroll into view, then stay. One CSS rule on a
view timeline: no script, no listener, nothing hidden in the element's own style.

## How it works

`animation-timeline: view()` drives a keyframe whose `from` is `opacity: var(--motion-reveal-opacity)` and
`translate: 0 var(--motion-offset-reveal)`. There is no `to`: the end state is the element's own style.

- **Hidden only in the keyframe.** Without `animation-timeline` support (the rule sits behind `@supports`), with
  an inactive timeline, or when printed, the element shows as written.
- **Revealed by the time it is in view.** `animation-range` ends inside `entry 100%`, the moment the element is
  fully inside the scrollport. When Tab scrolls a button into view just enough, its card is opaque. Tall blocks
  finish after 40% of the scrollport (`entry min(100%, 40svh)`), with `entry 100%` before it for engines that
  reject `min()` there.
- **Order and Firefox.** The `animation` shorthand comes first and `animation-timeline` after it, since the
  shorthand resets the timeline. Its `1ms` duration is for Firefox, which skips a 0s animation even on a scroll
  timeline.
- `linear` easing: the reader's scrolling is the clock. Only `opacity` and `translate` animate.

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `as` | `div`, `section`, `article`, `li`, `figure`, `aside` | `div` | The element to render |
| `className`, … | | | Everything an HTML element takes |

## Behaviour

| Condition | What happens |
| --- | --- |
| No `animation-timeline` support | No animation: the block is visible where it is |
| Reduced motion | The tokens are `opacity: 1` and `0px`: the animation is attached and changes nothing |
| Keyboard focus or an anchor jump | The block is fully in view, so it is fully revealed |
| Print | No animation |
| Already in view at load | Shown at its progress, fully if it is fully in view |

## Use it

- On feature cards, testimonials and figures below the first screen of a marketing page.
- Once per block, not on each line of a list or table.

## When not to use

- On the first screen's heading, lead or main action: they are what the page says before anyone scrolls.
- On app screens (dashboards, forms, tables, settings), and on rows people scan many times a day (M1).
- Together with a `transition` on `opacity` or `translate` of the same element, or an `opacity-0` class:
  that hides the block where the timeline does not run.
- Inside a wrapper with `overflow: hidden` that does not scroll: `view()` attaches to the nearest scroll
  container. Use `overflow: clip` to cut overflow.

## Metadata

`surface: marketing`, `weight: light`, `loops: false`, `scroll: true`, `needs: []`.
