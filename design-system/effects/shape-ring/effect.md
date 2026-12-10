# Shape: ring

A ring, or an arc of one with round caps, as a signed distance: a progress ring, an orbit, an outline. On its
own it draws white coverage; its use is as another layer's `mask`, as the outline a material reads through its
`shape` prop, or joined with another shape through `with`.

## What it draws

`sdf.ring` for the whole ring and `sdf.arc` below 360 degrees: the distance in CSS px to a band of `thickness`
around a circle of `radius`, negative inside. `arc` is how many degrees are drawn and `angle` where the arc's
middle points (90: up), so an arc grows symmetrically from that point. An `arc` of 0 draws nothing. The canvas
antialiases the edge over one device pixel. `with`, `combine` and `smooth` work as in `shape-circle`.

Split: one shape. Techniques: signed distance functions, smooth minimum.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `center` | vec2 | `[0.5, 0.5]` | `pointer`, `scroll`, `intro` | The centre, in `units` |
| `radius` | 0–4096 | 0.3 | `pointer`, `scroll`, `intro` | To the middle of the band |
| `thickness` | 0–1024 | 0.04 | `scroll`, `intro` | The band's width |
| `arc` | 0–360 | 360 | `scroll`, `intro`, `pointer` | Degrees drawn; 360 is the whole ring |
| `angle` | −360–360 | 90 | `scroll`, `time` | Where the arc's middle points, in degrees (0: right, 90: up) |
| `units` | `uv`, `px`, `anchor` | `uv` | — | As in `shape-circle`; sizes in `uv` and `anchor` are fractions of the frame's shorter side |
| `with` | a shape layer's id | — | — | Another shape to combine with (recompiles) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | How the two combine |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | Width of the rounded join in CSS px |

A progress ring that starts at the top and fills clockwise binds `arc` to `[0, 360]` and `angle` to
`[90, -90]` with the same source, so the start stays at the top while the arc grows (`ScrollProgress` story).
`angle` with a `time` binding spins the arc.

## Budget

Shape, tier T1, folded into the shader of the layer that reads it (no pass of its own). It moves only when a
prop is bound.

## Accessibility

A shape draws no content. A ring that shows progress is decoration: the value it stands for belongs in the page
as text or a `meter`/`progressbar`.

## Use it

- A progress ring over a scroll scene, an orbit around an icon, a spinner on a hero (`angle` with `time`).
- As the `shape` of `neon`: a neon ring.

## When not to use

- As the only display of a value: the canvas is decoration (`aria-hidden`), so the value would be lost to
  assistive technology.
- For a loading spinner in an app: the `spinner` component is accessible and costs no WebGL context.
- For a static ring: CSS `border` with `border-radius` costs nothing.

## Sources

Written for Pottery from Inigo Quilez's "2D distance functions" (ring and arc) and "Smooth minimum"
(iquilezles.org); no code was copied.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
