# Gradient map

Recolors the layers below by lightness: each pixel's perceptual lightness picks a color on a ramp of token
colors. Two stops make a duotone; more make a brand palette out of any field, photo-like or not.

## What it does to what is below

The straight color below is converted to OKLab and its lightness `L` is remapped: `t = (L − low) / (high −
low)`, clamped to 0–1. `t` is looked up on the `stops` ramp in OKLab (`color.ramp`), smooth or `stepped`, and
the result replaces the color, keeping the coverage below. Hue and chroma below are discarded: only lightness
survives. Where nothing is below, it draws nothing.

Shadows take the darker end of the ramp in every theme. In a dark theme `--color-surface-inverse` is light and
`--color-primary-subtle` dark, so the ramp would run the other way and the sun would come out darker than the
sky; when the last stop is darker than the first, the ramp is read from its other end. The colors still follow
the theme; for a fixed look, use tokens that do not change with it (`--color-glow-*`). For a negative on
purpose, set `invert`: listing the stops from light to dark does not make one.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `stops` | 2–8 stops `{ color, at }`, `at` 0–1 ascending | inverse surface 0, primary 0.55, primary subtle 1 | — | The ramp: shadows take the darker end, highlights the lighter |
| `low` | 0–1 | 0 | — | The lightness that maps to the start of the ramp |
| `high` | 0–1 | 1 | — | The lightness that maps to the end. Bring `low` and `high` together for more contrast |
| `stepped` | boolean | `false` | — | Hold each stop's color until the next: posterized bands (they alias at their edges) |
| `invert` | boolean | `false` | — | A negative: shadows take the lighter end |

## Budget

Pointwise, tier T0: on its own it renders once. One OKLab conversion, a ramp lookup of up to 7 segment tests and a
conversion back (`color.oklab` 1.9×, `color.ramp` 5.5× the baseline in `std/costs.ts`), folded into the shader of
the layers below; no pass of its own. On SwiftShader at 1280×720, over a test field that costs 2.6–3.2× the
baseline alone, the field and this effect measured 8.1–9.1× the baseline with the default three stops (two runs,
each frame read back as for the baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. It does not move. A ramp whose stops are close
in lightness flattens the picture: text over it is measured by `pottery verify` (`text-over-effect`), not
guessed.

## Use it

- Above a generator to bring any field into the brand's colors: `flow-field` + `gradient-map` is the
  "flowing ink" look of the plan's look table.
- With two stops as a duotone, or `stepped` with 3–5 stops for a poster look.

## When not to use

- To color something that already has the right colors: it throws hue away.
- With stops listed out of order: later segments are skipped and colors jump.
- Over photographs of people: a duotone of skin is a strong stylistic choice, not a neutral finish.

## Sources

Written for Pottery: the classic gradient map (lightness to a color lookup), done in OKLab so the lightness
steps are even.

- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
