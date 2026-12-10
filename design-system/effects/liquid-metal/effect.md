# Liquid metal

Chrome bands flowing over a shape and bending around its outline, like polished metal catching a studio light. It
reads a shape layer through `shape`: a logo (`svg-mask`), a heading (`text-mask`) or a primitive.

## What it draws

Inside the shape, a stripe phase is built from four things: the canvas position along `angle` × `repetition`
(parallel bands), the shape's edge gradient × `bend` (bands that curve around the outline, as on a rounded
surface), a simplex-noise warp × `distortion` (the liquid wobble) and time × `speed` (the flow). The phase reads a
repeating ramp of token colors in OKLab; red and blue read it `shift` ahead of and behind green, which fringes the
band edges like a reflective surface. The color is brighter toward the shape's middle and darker at the rim.

The edge gradient comes from the shape: `text-mask` and `svg-mask` make a smooth one (a Poisson solve); a
primitive has none, so a rounded bevel of `bevel` px is made from its distance.

Split: a generator that reads a shape, in a T2 field. Techniques: Poisson edge gradient, stepped ramp, simplex
noise.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `shape` | a shape layer's id | — | — | The shape the metal fills. Without one it draws nothing |
| `stops` | ramp, ≥ 2 stops | fg, fg-subtle, fg, fg-subtle, fg | — | One period of the bands; make the first and last the same color so the bands repeat seamlessly |
| `repetition` | 0.5–12 | 3 | — | Band periods across the canvas's height |
| `bend` | 0–4 | 1.6 | — | How far the bands follow the outline inward |
| `distortion` | 0–1.5 | 0.35 | `scroll`, `intro`, `pointer` | How much noise ripples the bands |
| `shift` | 0–0.3 | 0.05 | — | Red/blue phase shift: color fringes at band edges |
| `angle` | −180–180 | 70 | — | Direction of the bands, in degrees |
| `speed` | 0–2 | 0.25 | — | Band periods the flow moves per second. Not bindable: it multiplies the clock, so a changing speed would jump the phase |
| `bevel` | 2–200 | 24 | — | CSS px of the bevel made from distance, for shapes without an edge gradient |

The default ramp runs between the two text tokens, `--color-fg` and `--color-fg-subtle`, so the metal is neutral
steel in both themes: near-black and grey bands in the light theme, white and pale grey in the dark one. Every
band, rim and middle, stays above 4.5:1 on a surface (5.6:1 or more measured), so a word or a mark in metal reads whole. A brand ramp
(`BrandDisc` story) gives tinted metal.

A ramp with surface colors in it (`--color-surface`, a `*-subtle` token) is brighter chrome, and its light
bands vanish into a page of the same color: with the first default a heading measured 1.06:1 at its lightest band
and had 52–78 % of its area under 3:1. Keep such a ramp for a shape that says nothing (a disc, a pill).

## Budget

Generator, tier T2: it renders at half resolution into its own pass and is upscaled onto the screen pass (two
passes). Put `mask` on the layer with the same shape: the screen pass then cuts the upscaled metal with a
full-resolution edge. One simplex noise and three ramp reads per pixel, inside the shape only. It reads `time`, so
the canvas runs at 30 fps; under reduced motion it holds its still (1.8 s in). The governor is on.

## Accessibility

The text or logo stays in the DOM through `text-mask` or `svg-mask`. The flow is slow and continuous; the pause
control appears after 5 seconds.

## Use it

- A brand mark or a one-word display heading on a hero or a launch page.
- A coin, a badge or a pill on a feature section (`shape-circle`, `shape-capsule` with `bevel`).

## When not to use

- Small sizes (under about 64 px): the bands and the bevel need room; it turns to noise.
- Over or behind text: the metal's bands change contrast every few pixels.
- With surface colors in `stops` on a heading or a logo: those bands disappear against the page and take parts of
  the letters with them.
- More than one T2 layer in a viewport (the budget allows one): a liquid-metal logo next to `fluted-glass` or
  `trail` is over budget.
- Body text or long headings: the field is per shape, and filled text is harder to read.

## Sources

The idea of reading a smooth edge gradient (a Poisson solve) into a striped, chromatically shifted phase follows
Paper Shaders' liquid-metal (Apache-2.0); the structure here (phase terms, ramp, OKLab, the bevel fallback) was
written for Pottery and no code was copied. Simplex noise: Ken Perlin's simplex noise as written in the standard
chunk `noise.simplex2`.

- Paper Shaders, `liquid-metal` (Apache-2.0; its idea was followed, its code was not copied): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/liquid-metal.ts
- Stefan Gustavson, "Simplex noise demystified" (2005): https://github.com/stegu/perlin-noise/blob/master/simplexnoise.pdf
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
