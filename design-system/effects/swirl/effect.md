# Swirl

Twists the layers below around a point, like a spoon stirred through paint, or wraps them around it in polar
coordinates so stripes become rings and rays.

## What it does to what is below

A warp: it moves where the layers below are drawn. In `swirl` mode each pixel turns around `center` by
`amount × (1 − r / radius)²` radians, in aspect-correct space so the swirl stays round. The turn is largest at
the center and falls smoothly to none at `radius`, so the edge of the swirl leaves the image untouched without
a seam.

In `polar` mode the layers below are wrapped around `center`: the angle around it becomes their horizontal
axis and the distance (`r / radius`, clamped to 1) their vertical one. Around one turn the horizontal axis runs
0 → 1 → 0, a mirror, so the image meets itself without a seam. `amount` twists the rings into a spiral
(`amount × 0.1` turns per `radius`).

Static unless `amount` is bound: bound to `time` the swirl keeps winding, to `scroll` or `intro` it builds as
the section arrives, to `pointer` it follows the pointer's position.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `mode` | `swirl`, `polar` | `swirl` | — | Twist around the center, or wrap into polar coordinates. Compile time |
| `amount` | −6–6 | 1.5 | `time`, `pointer`, `scroll`, `intro` | `swirl`: radians of turn at the center, negative turns the other way. `polar`: spiral twist |
| `radius` | 0.05–1.5 | 0.6 | — | `swirl`: where the turn falls to none. `polar`: the distance that reaches the top of the layers below. In units of the short side |
| `center` | 0–1 each | `[0.5, 0.5]` | — | The point it turns around, in canvas uv |

## Budget

Warp, tier T1: one rotation (a sin and a cos) per pixel, or one `atan` in `polar`, folded into the shader of the
layers below and, with the warps next to it, into one coordinate function; it adds no pass. A gather directly
below it makes the compiler render that gather to a texture first (README, rule 3), as the pixelate story
`UnderSwirl` shows. Static over a static field; bound to `time` the canvas runs its frame loop at 30 fps. On
SwiftShader at 1280×720, over a test field that costs 2.6–3.2× the baseline alone, the field and this effect
measured 3.8–4.4× the baseline in `swirl`, 3.0–3.9× in `polar` (two runs, each frame read back as for the
baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. Bound to `time` it moves on its own, so the
canvas shows its pause control after 5 s. Under reduced motion `time` holds the still, `pointer` is off and
`scroll` and `intro` take their end values, so nothing moves. Spinning imagery can make some people dizzy: keep
a `time`-bound swirl slow.

## Use it

- A slow `time`-bound swirl over a gradient for a hypnotic, liquid hero.
- `polar` over stripes or rays for rings, tunnels and sunbursts from a linear field.
- `amount` bound to `scroll` to twist a section's background as it passes.

## When not to use

- Behind body text: twisted stripes under letters are hard to read.
- Directly above a gather when one pass matters: the compiler adds one.
- At a large `amount` with a small `radius`: the turn changes so fast near the center that the image shreds
  into moiré.
- `polar` over a field that is not meant to repeat sideways: the mirror at the seam shows as a symmetric fold.

## Sources

Written for Pottery: a twirl distortion with a quadratic falloff and the standard Cartesian-to-polar mapping,
both textbook image-warping techniques.
