# Grain gradient

Flat bands of token color cut from a soft shape, with every band edge broken up by a fine grain, like a
screen-printed poster or a risograph. Bolder and more editorial than a smooth gradient.

## What it draws

A shape field from 0 to 1: a rolling `wave` (the first color on top, the last along the bottom), `ripple`s
spreading from below the middle, a breathing `blob`, or a `sphere` lit by a light that circles it. A 3-octave
fbm pushes the field and its edges around so no band is a clean curve. Grain of one CSS pixel (a PCG hash, fixed
in place) is added to the field before it is cut into `steps` bands, so the grain shows only where it tips a
pixel into the next band: at the edges. Each band takes its color from a ramp through `colors` in OKLab; band
edges are antialiased with `fwidth` and widened by `softness`.

Split: generator only. Techniques: shape fields, fbm wobble, stepped ramp, ordered noise before quantizing.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `shape` | `wave`, `ripple`, `blob`, `sphere` | `wave` | — | The field. Compile time: changing it recompiles |
| `colors` | 2–8 token variables | `--color-surface`, `--color-decor-1-soft`, `--color-decor-2`, `--color-primary` | — | The ramp, first color where the field is 0 |
| `steps` | 2–16 | 7 | — | Bands across the whole ramp |
| `softness` | 0–1 | 0.3 | — | 0 is a crisp, antialiased edge; 1 blends the bands into a smooth gradient |
| `grain` | 0–1 | 0.5 | `scroll`, `intro` | How far the grain reaches across a band edge |
| `speed` | 0–2 | 0.5 | — | How fast the shape moves; the grain never moves |

With the default `wave`, the page surface and the soft decorative color sit at the top, where a hero's copy goes
(body and secondary text both read there), a decorative band follows (body text only), and the strongest color
rolls along the bottom like a horizon. Keep text over the first colors of the ramp.

## Budget

Generator, tier T1, one pass at full resolution (the grain has hard edges, so this effect never
renders small and the canvas takes the screen's resolution: `edges`). Measured on SwiftShader at 1280×720: about 13–14× the baseline (T1 allows 24× on this scale). In
`pottery verify` on this machine's GPU it measured T1. 30 fps while it animates; the still is at 1.2 s with a
2.5 s `firstFrameOffset`.

## Bindings

- `grain` ← `scroll`: the print texture builds up as the section passes through.
- `grain` ← `intro`: starts smooth and roughens as the canvas first shows.

## Light theme

An opaque field: the token colors change with the theme. With the default palette the light theme is a white
sky over blue bands, the dark theme a black sky over a glowing blue horizon.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still; the
grain is fixed in place, so even a moving canvas does not flicker. Text over it passed `text-over-effect` in
light, dark, reduced motion and at 360 px with the hero story's layout (copy in the upper half).

## Use it

- Editorial and campaign heroes, section dividers, poster-like covers.
- With few `steps` and much `grain` for a screen-printed look; many steps and `softness` near 1 for a gradient
  with a printed finish.

## When not to use

- Behind text placed over the strongest bands: the last colors of the ramp are usually too strong for body text.
- With `grain` at 1 behind small text: the dithered edges make glyph edges harder to read.
- On app screens or behind data: it is a mood, not a surface.
- Together with the `grain` effect on the same canvas: it already has grain; two grains read as noise.

## Sources

Value-noise fbm with per-octave rotation after Inigo Quilez, "fBM" (iquilezles.org); PCG hash after Jarzynski
and Olano (2020). The structure (shape fields, fbm on the edges, grain before a stepped ramp) follows Paper
Shaders' grain-gradient (Apache-2.0), credited in the source; the shapes and the code are written for Pottery.

- Inigo Quilez, "fBM": https://iquilezles.org/articles/fbm/
- Mark Jarzynski and Marc Olano, "Hash Functions for GPU Rendering", JCGT 9(3), 2020: https://www.jcgt.org/published/0009/03/02/
- Paper Shaders, `grain-gradient` (Apache-2.0; its structure was followed, its code was not copied): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/grain-gradient.ts
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
