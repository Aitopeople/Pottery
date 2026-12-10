# Pixelate

Redraws the layers below as big square pixels, or as round dots like an LED wall. Bound to scroll, an image
resolves from blocks into focus as the section arrives.

## What it does to what is below

A gather: it reads the layers below at another pixel than its own. The canvas is split into cells of `size`
CSS px, counted from the canvas center so the grid is symmetric and a change of size grows from the middle.
Each cell takes the color the layers below have at its center. `circle` draws each cell as a round dot;
`gap` shrinks the square or dot inside its cell, leaving the page showing between them. The dot's edge is
antialiased with `fwidth`.

Because it reads below at the cell's center, the layers below render to a texture first: one extra pass.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `size` | 1–64 | 12 | `scroll`, `intro`, `scroll-velocity` | Cell size in CSS px; 1 is the layers below as they are |
| `shape` | `square`, `circle` | `square` | — | Square cells, or round dots. Compile time |
| `gap` | 0–0.6 | 0 | — | Space between cells, as a share of the cell |

## Budget

Gather, tier T1: one texture read per pixel plus the pass that renders the layers below to a texture (2 passes
alone or over a generator). A warp directly above it adds one more pass (README, rule 3): the `UnderSwirl` story
has 3, the canvas's limit. Static unless `size` is bound. On SwiftShader at 1280×720, over a test field that costs
2.6–3.2× the baseline alone, the field and this effect measured 4.1–7.6× the baseline in its 2 passes, 5.6–6.5×
with `circle` and a gap (two runs, each frame read back as for the baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. A pixelated image hides its detail: if the
image carries meaning (a product photo, a chart), it needs a text alternative that does not depend on seeing
it, or `size` bound so that it resolves to 1. Under reduced motion bound values take their end value, so a
scroll-bound `size` shows its resolved state.

## Use it

- `size` bound to `scroll` from large to 1: a background that comes into focus as the reader arrives.
- `circle` with a `gap` over a gradient for an LED or scoreboard look.
- With `dither` above it for a retro, low-resolution game look.

## When not to use

- On a canvas that already has a gather: two gathers cost a third pass and the 3-pass budget.
- Over text or UI drawn into the canvas: letters break into unreadable blocks.
- To hide or censor content: the colors of each cell still leak what is below.
- With `size` bound to `scroll-velocity` on a long page: the image jumps between sharp and blocky at every
  scroll.

## Sources

Written for Pottery: cell-center sampling on a grid, the standard mosaic filter.
