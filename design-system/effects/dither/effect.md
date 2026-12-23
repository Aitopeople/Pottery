# Dither

Redraws the layers below with a few token colors and an ordered (Bayer) dither pattern on a grid of
pixels: the retro, one-bit-printer look, in the brand's colors.

## What it does to what is below

The OKLab lightness of the straight color below, placed between the first and the last color's own lightness
and stretched by `contrast` around the middle, gives `t` from 0 to 1. The palette is read as a ramp from its
first color to its last: `t` falls between two neighbouring colors, and the Bayer threshold of the pixel's cell
(`finish.bayer`, 2×2, 4×4 or 8×8) picks one of the two. A cell is `pixel` CSS pixels, rounded to
whole rendered pixels, so the pattern looks the same size on every display and all its cells are equal. The coverage below is kept; where nothing is
below, it draws nothing.

List the colors dark to light (or in the order you want lightness to walk them). Because `t` is measured
between the two ends' own lightness, a theme that flips the tokens flips the palette with them: the default
palette is dark to light in the light theme and light to dark in the dark one, and the image keeps its light
and dark parts in both. For chunky blocks of one color each, put `pixelate` below with a cell size that is a
multiple of the dither's.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 2–8 tokens | inverse surface, primary, primary subtle | — | The palette, dark to light |
| `matrix` | `"2"`, `"4"`, `"8"` | `"4"` | — | The Bayer matrix: 2 is coarse and patterned, 8 the finest steps |
| `pixel` | 1–8 (CSS px) | 2 | — | Cell size of the pattern |
| `contrast` | 0.5–2 | 1 | — | Stretches lightness around the middle before dithering: more of the first and last colors |

## Budget

Pointwise, tier T1 (the plan's tier for it). One OKLab conversion, the Bayer threshold (`finish.bayer`, 1.9× the
baseline in `std/costs.ts`) and one array read per pixel, folded into the shader of the layers below; no pass of
its own. Its cells have hard edges, so the canvas renders at the screen's resolution (`edges`). It does not read time: over a static field it renders once. On SwiftShader at 1280×720, over a test field
that costs 2.6–3.2× the baseline alone, the field and this effect measured 6.1–7.1× the baseline with the 4×4
matrix, 6.6–6.7× with 8×8 (two runs, each frame read back as for the baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. It does not move on its own, but a dithered
field that moves below it shimmers: the pattern stays put while the colors change under it. Keep the field
below slow, and text off the pattern (on a surface of its own); `pottery verify` measures it.

## Use it

- Over a slow generator for a retro hero: `flow-field` + `dither` with two tokens is the plan's "retro
  dither" look.
- With `matrix="8"` and four or more colors when the bands should read as a gradient.

## When not to use

- Inside a T2 field: the field is upscaled, and the pattern turns to blur.
- To hide banding: the runtime dithers every output already, invisibly. This is a visible style.
- Behind small body text: the pattern fights the letter shapes.

## Sources

Written for Pottery from ordered dithering (Bryce Bayer, "An optimum method for two-level rendition of
continuous-tone pictures", 1973), via the standard `finish.bayer` chunk, with the palette walked as a ramp.

- Bryce Bayer, "An optimum method for two-level rendition of continuous-tone pictures", IEEE ICC 1973 (summarized): https://en.wikipedia.org/wiki/Ordered_dithering
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
