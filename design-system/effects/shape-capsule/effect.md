# Shape: capsule

A thick segment with round ends as a signed distance: a pill, a stroke at any angle, a bar. On its own it draws
white coverage; its use is as another layer's `mask`, as the outline a material reads through its `shape` prop,
or joined with another shape through `with`.

## What it draws

`sdf.capsule`: the distance in CSS px to the segment from `from` to `to`, minus `radius`, negative inside. Any
two points make a stroke of any angle with round caps. The canvas antialiases the edge over one device pixel.
`with`, `combine` and `smooth` work as in `shape-circle`: two crossed capsules with `smooth` make a soft plus.

Split: one shape. Techniques: signed distance functions, smooth minimum.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `from` | vec2 | `[0.3, 0.5]` | `pointer`, `scroll`, `intro` | One end, in `units` |
| `to` | vec2 | `[0.7, 0.5]` | `pointer`, `scroll`, `intro` | The other end |
| `radius` | 0–2048 | 0.08 | `scroll`, `intro` | Half the stroke's width; in `uv` and `anchor` a fraction of the frame's shorter side |
| `units` | `uv`, `px`, `anchor` | `uv` | — | As in `shape-circle` |
| `with` | a shape layer's id | — | — | Another shape to combine with (recompiles) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | How the two combine |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | Width of the rounded join in CSS px |

`from` and `to` take a `pointer` binding with `axis: "xy"` (a stroke from a fixed point to the pointer). A
`scroll` or `intro` binding on them gives one number to both axes, which moves the end along the diagonal;
bind `radius` to swell or thin the stroke instead.

## Budget

Shape, tier T1, folded into the shader of the layer that reads it (no pass of its own).

## Accessibility

A shape draws no content.

## Use it

- A pill-shaped highlight behind a word, a stroke that thickens with scroll, an underline mask.
- Joined to other shapes with `smooth` for soft, hand-made forms.

## When not to use

- For a pill-shaped button or badge: CSS `border-radius: 9999px` on the element itself.
- For a path of many segments (a pointer trail): `pointer-stir` and `trail` read the runtime's pointer path;
  chaining capsule layers costs a layer each.
- For a progress bar: the `progress` component carries the value for assistive technology.

## Sources

Written for Pottery from Inigo Quilez's "2D distance functions" (segment) and "Smooth minimum"
(iquilezles.org); no code was copied.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
