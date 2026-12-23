# Line waves

Thin lines of light waving across a section: up to twelve sine waves in a loose bundle that twists and
breathes, each with a sharp core and a soft halo. A fine pointer gathers the lines toward it. In a dark theme
they glow; in a light theme they are drawn as ink.

## What it draws

`count` lines spread evenly over a band `spread` tall, centered on the canvas. Each is a sine wave whose
frequency and speed rise a little from the first line to the last, riding a slow swell shared by all of them,
so neighbouring lines drift in and out of phase. Near a fine pointer a Gaussian bump pulls every line toward the
pointer's height (`pull`).

For each line a pixel takes its distance: the vertical gap divided by the length of the slope's normal,
`|y − f(x)| / √(1 + f′(x)²)`, exact enough for gentle waves and cheap, since f′ is written out. The distance in
CSS px becomes light: an antialiased core of `width` and a `1/d` halo scaled by `glow` that fades to zero at a set
reach (40 × width × (1 + glow) px). The light of all lines is added in linear RGB; the lines' places on the color
ramp are averaged by their light, so the color is read and converted from OKLab once per pixel.

Pixels further from the band than the halo's reach return before the loop, so the empty part of a section costs
almost nothing.

Split: generator only. Techniques: analytic curves with a slope-corrected distance, `pattern.curveGlow`'s core and
halo written inline (one `fwidth` per pixel instead of one per line, and a halo that ends), light added in
linear, OKLab ramp, `tanh` tone mapping.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 1–8 token variables | `--color-glow-3`, `--color-glow-2`, `--color-glow-1` | — | The ramp, from the first line to the last |
| `count` | 1–12 | 7 | — | Lines. A loop of 12 gated at runtime, so changing it does not recompile |
| `amplitude` | 0–1 | 0.5 | `pointer`, `scroll`, `intro` | How high the waves rise |
| `spread` | 0–1 | 0.35 | `scroll`, `intro` | Height of the band the lines share, as a share of the short side. 0 puts them all on one line |
| `glow` | 0–2 | 0.6 | `scroll`, `intro` | Halo strength; 0 is a plain hairline |
| `width` | 0.5–4 | 1.2 | — | Core width in CSS px |
| `pull` | 0–1 | 0.5 | — | How strongly a fine pointer gathers the lines toward its height |
| `speed` | 0–2 | 0.4 | — | How fast the waves travel |

## Budget

Generator, tier T1, one pass at full resolution. Measured on SwiftShader at 1280×720: about 8× the baseline at the
defaults and 11× at the most (12 lines, full spread and amplitude, the widest glow), so within T1's 24× on this scale. A first
version with `pattern_curveGlow` per line and the color ramp read per line measured 27× at 12 lines: the `fwidth`
and the ramp moved out of the loop. In `pottery verify` on this machine's GPU it measured T1. It reads `time` and
the pointer, so it runs at 30 fps, 60 while a fine pointer is over the page. The still is at 1.2 s with a 3 s
`firstFrameOffset`.

## Bindings

- `spread` ← `intro`: the bundle opens from one line as the canvas first shows (story `OpenOnIntro`).
- `amplitude` ← `scroll`: the waves grow as the section passes through (story `ScrollBound`).
- `amplitude` ← `pointer` (y): they rise as the pointer moves up. `pull` gathers the lines under a fine pointer
  without any binding; on touch and under reduced motion there is no pull.

## Light theme

`themes: { light: "ink" }`. Light added to a white page would vanish, so in a light theme (`c.dark` 0) the lines
are ink: the same color a little darker and richer, with coverage `1 − exp(−2·light²)`, so the cores are solid and
the halos only a faint wash. In a dark theme the light is added, tone mapped with `tanh` and kept with alpha below
it so it adds to the page.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still and the
lines do not gather toward the pointer. The hero story keeps the copy above the canvas, which covers the lower part
of the section; it passed `text-over-effect` in light, dark, reduced motion and at 360 px.

## Use it

- Across the lower part of a hero or a section divider, under or beside the copy.
- With `glow` 0 and hairline widths, as a quiet technical motif for monitoring, audio or network products.

## When not to use

- Behind lines of text: the cores are as thin and as strong as type and fight it for legibility.
- With a busy background under it: the lines need a calm, flat page to read.
- More than one band per page: repeated, the motif turns into decoration.
- On app screens: it keeps moving.

## Sources

Glowing sine-wave lines are a common background; the technique (analytic curves, a distance with a slope
correction, a 1/d halo added in linear) was named by watching the line-wave backgrounds listed in
`docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` §2 (React Bits' LineWaves, FloatingLines,
Threads); no code was taken from them. The slope-corrected distance to an implicit curve follows I. Quilez,
"Distance estimation" (iquilezles.org/articles/distance). OKLab after B. Ottosson (2020); tanh tone mapping.

- Inigo Quilez, "distance estimation" (dividing by the gradient): https://iquilezles.org/articles/distance/
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
