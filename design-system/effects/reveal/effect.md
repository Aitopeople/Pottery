# Reveal

A mask over the layers below it: inside the shape they show, outside it the canvas is clear and the page shows
through. `open` (0–1) says how far the shape has opened and takes an `intro` or `scroll` binding, so a
full-stage reveal is drawn in the shader. Scroll scenes use it instead of animating `clip-path`, which repaints
the whole stage on every frame.

## What it draws

One signed distance per pixel, in CSS px, turned into coverage with a smooth step as wide as `softness` (never
narrower than a device pixel). The layers below are multiplied by that coverage, alpha included.

| `shape` | At `open` 0 | At `open` 1 |
| --- | --- | --- |
| `circle` | nothing | a circle from `center` past the farthest corner |
| `rounded-box` (default) | a box of `start` × the canvas at `center`, corners of `radius` | the whole canvas, square corners, centered |
| `wipe` | nothing | a straight edge has crossed the canvas in the direction `angle` |
| `dissolve` | nothing | every pixel, each showing once `open` passes its value of two octaves of value noise |

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `shape` | `circle`, `rounded-box`, `wipe`, `dissolve` | `rounded-box` | — | The mask's shape. Part of the shader's source: changing it recompiles |
| `open` | 0–1 | 1 | `intro`, `scroll` | How far the shape has opened |
| `center` | uv 0–1 | [0.5, 0.5] | — | Where the circle and the box start (y up) |
| `start` | 0–1 each | [0.6, 0.5] | — | `rounded-box`: width and height at `open` 0, as shares of the canvas |
| `radius` | 0–160 | 24 | — | `rounded-box`: corner radius at `open` 0 in CSS px, 0 at `open` 1 |
| `angle` | 0–360 | 90 | — | `wipe`: the direction it travels, in degrees (90 is upward) |
| `scale` | 16–480 | 96 | — | `dissolve`: feature size of the noise in CSS px |
| `softness` | 0–64 | 1 | — | Width of the edge in CSS px; 1 is crisp |

## Budget

Pointwise, tier T1: one distance (or two value-noise lookups for `dissolve`) per pixel, folded into the
shader of the layers below (no pass of its own). It reads no time, so with a `scroll` binding the canvas draws
only when the page scrolls, and with an `intro` binding only until the intro ends. Under reduced motion both
bindings take their end value: a mask whose `to` ends at 1 is fully open.

## Use it

- For a full-stage reveal in a scroll scene (`scene-expand`): a card-sized `rounded-box` growing to the stage
  as the scene scrolls, with `open={{ bind: "scroll", scene, to: [0, 1] }}`.
- For an entrance: a `circle` or `wipe` with an `intro` binding when a hero canvas first shows.
- Last above the layers it masks, below `grain` if the grain should cover the page outside the mask too.

## When not to use

- To hide or show DOM content: the mask covers only the canvas's own layers. Text and controls stay in the
  document, readable and focusable whatever `open` is.
- On app screens: a reveal is a marketing gesture. State changes in an app use the motion tokens.
- With `open` bound to `time` or left half open as a style: a mask that never finishes reads as a broken
  image. `dissolve` held part-way is the exception, as a texture, and then it should not move.

## Sources

Written for Pottery from the signed distance functions in Inigo Quilez's articles (circle, rounded box) and
value noise as in The Book of Shaders; the coverage step is the standard `fwidth` antialiasing.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- The Book of Shaders, "Noise": https://thebookofshaders.com/11/
