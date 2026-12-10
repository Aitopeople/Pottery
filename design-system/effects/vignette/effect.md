# Vignette

Makes the layers below fall off toward the corners: darker, more transparent, or toward a token color. It pulls the
eye to the middle of a hero and keeps busy edges from competing with the page around the canvas.

## What it does to what is below

An ellipse that follows the canvas shape (`finish.vignette`): 1 inside `radius`, 0 past `radius + softness`,
around `center`. The weight `k = mix(1 − strength, 1, v)` then scales what is below:

- `darken` multiplies the color by `k`, keeping its coverage: corners go toward `1 − strength` of their light.
- `fade` multiplies color and coverage by `k`: the corners turn transparent and the page shows through.
- `tint` mixes the straight color toward `color` by `1 − k` in OKLab, keeping the coverage: corners take on
  the token color. The default, `--color-surface`, melts the canvas into the page in both themes.

Where nothing is below, the vignette draws nothing.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `mode` | `darken`, `fade`, `tint` | `darken` | — | How the corners fall off. Compile time: changing it recompiles |
| `radius` | 0–1.5 | 0.75 | — | Where the falloff starts: 1 touches the middle of the edges, 1.41 the corners |
| `softness` | 0.05–1.5 | 0.6 | — | Width of the falloff |
| `strength` | 0–1 | 0.6 | — | How far the corners go: 0 changes nothing, 1 goes all the way (black, transparent or the token) |
| `center` | 0–1 each | `[0.5, 0.5]` | — | The middle of the ellipse, in canvas uv (y up) |
| `color` | a token | `--color-surface` | — | The `tint` target |

## Budget

Pointwise, tier T0: it does not move, so on its own it renders once and stops. One length and one smoothstep per
pixel (`finish.vignette`, 1.2× the baseline in `std/costs.ts`), folded into the shader of the layers below; it
adds no pass. On SwiftShader at 1280×720, over a test field that costs 2.6–3.2× the baseline alone, the field and
this effect measured `darken` 2.7–4.2× the baseline, `tint` 5.2–5.8× (two runs, each frame read back as for the
baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. The vignette does not move, so it needs no
pause control of its own. `darken` lowers the contrast of anything light near the corners: keep text away
from them or on a surface of its own, and let `pottery verify` measure it (`text-over-effect`).

## Use it

- Near the top of the stack, once, after the generators and color layers.
- `fade` or `tint` when the canvas sits on a page and its hard edge should disappear.

## When not to use

- To hide a low-contrast heading by darkening behind it: put the heading on a surface instead.
- Several times in one canvas: one vignette is a finish; stacked ones just change its numbers.
- Over an app screen's content: it dims data at the edges, where people look for controls.

## Sources

Written for Pottery: an elliptical falloff by distance from the center, the common lens-vignette model.

- Vignetting (the lens falloff the effect imitates): https://en.wikipedia.org/wiki/Vignetting
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
