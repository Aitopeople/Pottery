# Mesh gradient

Soft fields of color that drift into each other: up to eight token colors, each held by a point that wanders
slowly across the canvas, blended so every midpoint stays vivid. The classic premium hero background.

## What it draws

Eight points move on slow Lissajous paths computed on the CPU once per frame (`cpu` → `x_anchors`); `count`
of them take part. Each pixel is the inverse-distance-weighted average (1/d^3.5) of the points' colors in OKLab,
so two blues meet in a blue, not a grey. Before the weighting, two sine warps cross each other and fold the
coordinates, strongest in the middle so the edges stay calm: a color stretches into a long, slow bend. A swirl turns
the field by an angle that grows with the radius. The points take the colors in turn: four points over the four
default colors use each once, six repeat the first two.

Split: generator only (warp, color mapping and blending are inside). Technique: inverse-distance weighting.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 2–8 token variables | `--color-decor-1-soft`, `--color-surface`, `--color-decor-1`, `--color-decor-2` | — | The point colors, in turn |
| `count` | 2–8 | 4 | — | Points that take part. A runtime gate on a loop of 8: changing it does not recompile |
| `swirl` | −1–1 | 0.1 | `pointer`, `scroll` | Turn of the field, growing toward the rim; negative turns the other way |
| `distortion` | 0–1 | 0.8 | `scroll`, `intro` | Strength of the two sine warps; 0 leaves round, quiet fields, 1 the deepest folds |
| `speed` | 0–2 | 0.6 | — | How fast the points wander |

The default palette is `--color-decor-1`, its `-soft` step and `--color-decor-2`, made for colored areas that carry
text, with `--color-surface` as the rest between them. They change with the theme: pale blues and white in the light
one, deep blue, navy and near-black in the dark one. `text-fg` reads at 8.5:1 or more on any of them, and `text-fg-subtle` at 4.5:1 on the
soft ones only, so keep secondary text off this field or on a scrim (`bg-scrim`). Brighter tokens
(`--color-primary`, `--color-info`) look more vivid but cannot carry body text in both themes; use them for
panels without text (story `Vivid`).

## Budget

Generator, tier T1, one pass at full resolution. Measured on SwiftShader at 1280×720: about 4.5× the
baseline pass with the default 4 points, about 7× with 8 (T1 allows 12×). In `pottery verify` on this
machine's GPU it measured T1. It reads `time`, so the canvas runs at 30 fps (60 with a live pointer or scroll
binding). `firstFrameOffset` is 4 s, so frame 0 already shows a settled field; the still is at 1.2 s.

## Bindings

- `swirl` ← `pointer` (`axis: "x"`): the field turns as the pointer crosses the hero. Rests at `to[0]`.
- `swirl` / `distortion` ← `scroll`: the field winds up as the section passes through the viewport.
- `distortion` ← `intro`: starts round and calm, then bends as the canvas first shows.

## Light theme

An opaque field, so it needs no ink mode: the token colors themselves change with the theme.

## Accessibility

The canvas is decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows
the still; the pause control appears because it moves on its own for more than 5 s. Text over it is checked by
`pottery verify` (`text-over-effect`) at every still; the default palette passed in light, dark, reduced motion
and at 360 px.

## Use it

- Behind a hero or a section title, with `text-fg` copy.
- Under `grain` for a printed finish, or under `cursor-light` for a light the pointer moves.

## When not to use

- Behind dense body text, forms or tables: a moving field lowers legibility however good the contrast.
- With saturated, opposite hues (a red and a green): the inverse-distance blend shows every color at full
  strength, and loud pairs read as a test pattern.
- On app screens (lists, settings, dashboards): Drift flags effects outside marketing surfaces.
- For a still, two-color gradient: CSS does that for free.

## Sources

Inverse-distance weighting after D. Shepard, "A two-dimensional interpolation function for irregularly-spaced
data" (1968); OKLab after B. Ottosson (2020). The structure (1/d^3.5 weights, two center-weighted sine warps, a
swirl proportional to the radius) follows Paper Shaders' mesh-gradient (Apache-2.0), credited in the source;
the code is written for Pottery.

- Donald Shepard, "A two-dimensional interpolation function for irregularly-spaced data", ACM 1968: https://doi.org/10.1145/800186.810616
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
- Paper Shaders, `mesh-gradient` (Apache-2.0; its structure was followed, its code was not copied): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/mesh-gradient.ts
- Chris Wellons, "Prospecting for Hash Functions" (2018): the finalizer of the CPU-side integer hash that places the points, public domain; its mixing constants are xxHash's 32-bit primes: https://nullprogram.com/blog/2018/07/31/
