# Light rays

Shafts of light fanning out from a source, uneven and slowly shifting, with dust that seems to drift outward
along them and a glow where they start. The "god rays" hero. In a light theme they become ink.

## What it draws

Around the source, simplex noise is read on the direction vector (not the angle, so there is no seam where the
angle wraps), sharpened, and multiplied by a second, finer noise: uneven shafts. A radial sine, broken up by the
angular noise so it never forms rings, pulses outward, so light seems to stream away from the source. The shafts fall off with distance and are
masked to a fan around the axis from the source to the middle of the canvas (`spread`); a glow sits at the
source. The color runs across the fan along `colors` and goes toward white where light piles up. In a dark
theme the light is tone mapped (`tanh`) and `bloom` moves it from alpha-over toward additive light.

Split: generator only. Techniques: polar noise, radial flow, central glow.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 1–4 token variables | `--color-graphic-2`, `--color-graphic-1` | — | Tint across the fan |
| `origin` | each axis −0.5–1.5 (canvas uv, y up) | `[0.5, 1.1]` | `pointer`, `scroll`, `intro` | The source; above 1 is above the top edge |
| `spread` | 0–1 | 0.45 | `scroll`, `intro` | Width of the fan: 0 a narrow beam, 1 all the way round |
| `intensity` | 0–2 | 1 | `scroll`, `intro`, `pointer` | How much light |
| `bloom` | 0–1 | 0.5 | — | 0 covers like paint, 1 adds like light (and in ink, covers less) |
| `density` | 0–1 | 0.5 | — | How many shafts: few and broad to many and thin |
| `follow` | 0–1 | 0.3 | — | How far the source leans sideways toward a fine pointer |
| `speed` | 0–2 | 0.5 | — | How fast the shafts shift and the light streams |

## Budget

Generator, tier T1, one pass at full resolution. Measured on SwiftShader at 1280×720: about 11–14× the baseline
(T1 allows 16×). In `pottery verify` on this machine's GPU it measured T1. 30 fps, 60 while a pointer or scroll
binding is live or a fine pointer is over the page (it reads `c.pointer` for `follow`). The still is at 1.2 s
with a 3 s `firstFrameOffset`.

## Bindings

- `intensity` ← `scroll`: the light grows as the section scrolls into place (story `ScrollBound`).
- `intensity` / `spread` ← `intro`: the beam opens as the canvas first shows.
- `origin` ← `pointer` (`axis: "xy"`): the source sits on the pointer. A pointer binding rests at `to[0]` on
  both axes, so without a pointer (touch, reduced motion, a still) the source is at `(to[0], to[0])`, a corner
  for `to: [0, 1]`. For a source that rests at the top and only leans toward the pointer, use `follow` instead.

## Light theme

`themes: { light: "ink" }`. On a white page the shafts are drawn as ink: the same tint, darker and richer, with
the amount of light as alpha (at most 75 %), like beams seen through blue-tinted haze. `bloom` lowers how much
they cover. In a dark theme they are light.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still and
the source stays at `origin`. The shafts fade with distance, so copy placed away from the source sits on the
page background: the hero story (source above the top edge, copy at the bottom) passed `text-over-effect` in
light, dark, reduced motion and at 360 px.

## Use it

- A dark hero with the source just above the top edge and the copy below.
- With `blend="screen"` over `mesh-gradient` or `aurora`; with `grain` above it.
- `origin` in the middle and `spread` 1 for a burst behind a launch moment.

## When not to use

- With copy near the source: the glow there is the brightest part of the canvas.
- Behind a light section in a dark theme: the light assumes a dark page below it.
- Bound to the pointer on a page that is mostly used by touch: the source then sits at its rest value.
- On app screens.

## Sources

Simplex noise after S. Gustavson, "Simplex noise demystified" (2005); tanh tone mapping. The structure (angular
noise times light pulsing along the radius, a glow at the source, bloom mixing alpha-over with additive light)
follows Paper Shaders' god-rays (Apache-2.0), credited in the source; the code is written for Pottery.

- Stefan Gustavson, "Simplex noise demystified" (2005): https://github.com/stegu/perlin-noise/blob/master/simplexnoise.pdf
- Paper Shaders, `god-rays` (Apache-2.0; its structure was followed, its code was not copied): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/god-rays.ts
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
