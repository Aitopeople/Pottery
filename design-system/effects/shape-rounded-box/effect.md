# Shape: rounded box

A rectangle with rounded corners as a signed distance: card and window masks, frames, a pill. On its own it
draws white coverage; its use is as another layer's `mask`, as the outline a material reads through its `shape`
prop, or joined with another shape through `with`.

## What it draws

`sdf.roundedBox`: the distance in CSS px to a box of `size` with corners of `radius`, negative inside. The radius
is clamped to half the shorter side, so a large radius makes a pill. The canvas antialiases the edge over one
device pixel. With `units="anchor"` and `size={[1, 1]}` the box covers the anchored element exactly, so a field
can fill a card's own box. `with`, `combine` and `smooth` work as in `shape-circle`.

Split: one shape. Techniques: signed distance functions, smooth minimum.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `center` | vec2 | `[0.5, 0.5]` | `pointer`, `scroll`, `intro` | The centre, in `units` |
| `size` | vec2 | `[0.6, 0.5]` | `scroll`, `intro` | Width and height; in `uv` and `anchor`, fractions of the frame's width and height |
| `radius` | 0–2048 | 0.06 | `scroll`, `intro` | Corner radius; in `uv` and `anchor` a fraction of the frame's shorter side. At most half the box's shorter side |
| `units` | `uv`, `px`, `anchor` | `uv` | — | As in `shape-circle` |
| `with` | a shape layer's id | — | — | Another shape to combine with (recompiles) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | How the two combine |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | Width of the rounded join in CSS px |

A `scroll` or `intro` binding on `size` gives one number to both axes; to animate a box, bind `radius` (square
to pill, the `ScrollBound` story) or use two shapes.

## Budget

Shape, tier T1, folded into the shader of the layer that reads it (no pass of its own). `units="anchor"`
measures the element's box when the canvas mounts and on resize, never in the frame loop.

## Accessibility

A shape draws no content. With `units="anchor"`, the card it sits on keeps its text and role in the DOM; its
text must still meet contrast over whatever the canvas draws, which `pottery verify` checks
(`text-over-effect`).

## Use it

- A color field or glass confined to a card or a window (`units="anchor"`).
- A frame around a hero (`maskMode="invert"`), a neon sign's border (`neon` with `shape`).

## When not to use

- To round a DOM element: CSS `border-radius` does it for free and matches this shape's corners.
- For a box that only needs a gradient fill: a CSS gradient background needs no canvas.
- For many boxes (a grid of tiles): each box here is one layer; draw tiles with a generator instead.

## Sources

Written for Pottery from Inigo Quilez's "2D distance functions" (rounded box) and "Smooth minimum"
(iquilezles.org); no code was copied.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
