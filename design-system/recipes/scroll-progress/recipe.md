# Scroll progress

A thin bar across the top that fills as the reader scrolls. It tells how far into a long page or article the
reader is, on a CSS scroll timeline: no script, no listener.

## How it works

`animation-timeline: scroll(root block)` drives a keyframe from `scaleX(0)` to `scaleX(1)`. Only `transform`
animates, and nothing reads layout or styles while the page scrolls. The keyframes are one `<style>` that
React hoists into `<head>` once, however many bars the page renders.

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `scroller` | `root`, `nearest` | `root` | `root` follows the page and is fixed to the viewport's top; `nearest` follows the closest scrolling ancestor and sticks to its top |
| `className` | | | Placement on top of the defaults, e.g. `top-md` under a sticky header |

## Behaviour

| Condition | What happens |
| --- | --- |
| No `animation-timeline` support | The bar is hidden. The browser's scrollbar says the same thing |
| Reduced motion | The bar stays: it follows the reader's own scrolling and never moves by itself |
| Assistive technology | Hidden (`aria-hidden`): it repeats the scrollbar and has nothing to operate |

## Use it

- On marketing, article and documentation pages long enough that the reader wonders how much is left.

## When not to use

- When the document is short or the indicator tracks the wrong scroll container.
- As a loading or task progress indicator: that is `Progress`, with a value and a label.
- As the only sign of where the reader is: assistive technology does not see it, and it is hidden where
  `animation-timeline` is missing.
- Under a sticky header of the same color: the bar disappears into it. Move it below the header with
  `className`, or leave it out.

## Metadata

`surface: marketing`, `weight: light`, `loops: false`, `scroll: true`, `needs: []`.
