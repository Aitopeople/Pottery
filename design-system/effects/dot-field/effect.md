# Dot field

A grid of dots, one per cell, that parts around a fine pointer: the dots under it shrink and slide away, the
ones around it swell and take the accent color, so the grid opens a clearing with a raised rim. A slow wave
runs through the grid and swells the dots it passes.

## What it draws

The grid is centered on the canvas, `spacing` CSS px per cell. Each dot sits at its cell's center. With a fine
pointer over the canvas, each dot is pushed along the line from the pointer by `u·exp(−u²)`, where u is its
distance over the falloff radius: the push is smooth everywhere, zero under the pointer and far away, and largest
a little way out. The dots within about half the radius shrink (`exp(−4u²)`) and the ones near the radius swell
(`u²·e^(1−u²)`, 1 at the radius). The wave is two parabolic humps across the grid at different angles and speeds;
it swells the dots it passes.

Each pixel looks at the dots of its own cell and the eight around it: a dot never moves more than 0.45 of a cell
and never grows past 0.48 of one, so no dot can reach a pixel further away. The edge is antialiased over one
device pixel with `fwidth`. The color runs along a ramp of `colors` in OKLab: the first color at rest, the last
at the pointer's rim and the wave's crests.

Split: generator only. Techniques: cell grid with the 2×2 cells nearest the pixel, a radial push with a closed form, OKLab
ramp.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 1–8 token variables | `--color-line-strong`, `--color-primary` | — | The ramp: first color at rest, last at the rim and the crests |
| `spacing` | 8–64 | 24 | — | Cell size in CSS px |
| `size` | 0.04–0.4 | 0.12 | `scroll`, `intro` | Dot radius at rest, as a share of the cell |
| `falloff` | 0.05–1 | 0.3 | — | Radius of the pointer's reach, as a share of the canvas's short side |
| `push` | 0–1 | 0.6 | `scroll`, `intro` | How far the dots move and how much they shrink and swell around the pointer |
| `wave` | 0–1 | 0.35 | `scroll`, `intro` | How much the wave swells the dots and shifts their color |
| `speed` | 0–2 | 0.5 | — | How fast the wave travels |

The dots never grow past 0.48 of a cell, whatever `size`, `push` and `wave` add up to.

## Budget

Generator, tier T1, one pass at full resolution. `pottery verify` measures 3.7× the baseline pass (quartiles
3.4–3.8; T1 allows 8×), with or without a pointer. A dot moves at most 0.45 of a cell and grows to at most 0.48,
so a pixel needs only its own cell and the three around its nearest corner, written out without a loop; nine
cells in a loop measured 9×. The wave uses a parabola per period instead of a sine, and the cusp at the trough
is too small to see on a dot. It reads `time` and the pointer, so it runs at 30 fps, 60
while a fine pointer is over the page. The still is at 1.5 s with a 2 s `firstFrameOffset`.

## Bindings

- The pointer needs no binding: `Ctx.pointer` moves the dots on a fine pointer. On touch and under reduced motion
  there is no pointer, so the grid only carries the wave (and under reduced motion holds its still).
- `size` ← `intro`: the dots grow in as the canvas first shows (story `GrowOnIntro`).
- `wave` ← `scroll`: the swell rises as the section passes through (story `ScrollBound`).
- `push` ← `scroll` or `intro`: the pointer's effect fades in.

## Light theme

It draws the same in both themes: dots in token colors with coverage as alpha over the page. The default
`--color-line-strong` is a light-dark token, so resting dots are gray on a light page and a quiet gray on a dark
one; the accent is the primary color in both.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still and the
dots do not move for the pointer. The dots under body text cost contrast: in the dark theme the body text measured
4.3:1 over them, so the hero story puts a radial scrim behind the copy (`from-scrim`, the scrim token; 14.2:1). It passed
`text-over-effect` in light, dark, reduced motion and at 360 px.

## Use it

- Behind a developer-tool or data product's hero, where a grid reads as precision.
- As a playful empty state or a section background that answers the pointer.
- At `spacing` 10–14 with small dots, as a quiet halftone-like texture.

## When not to use

- Behind dense text, tables or forms: the grid competes with the content's own alignment.
- On touch-first pages as the main draw: without a fine pointer it is only a grid with a wave.
- Together with another pattern (halftone, dither) in the same view: two grids beat against each other (moiré).
- With very small `spacing` and large `size` at once: the dots merge into a flat tint and the effect is lost.

## Sources

A dot grid that responds to the pointer is a common interactive background; the technique (a cell grid, the
neighbouring cells a displaced dot can reach, a radial push) was named by watching the dot-grid backgrounds listed
in `docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` (Paper's dot-grid and dot-orbit, React
Bits' DotField and DotGrid); no code was taken from them. Those move particles on the CPU or orbit dots inside
their cells; here the push is a closed form in the shader. The
push `u·exp(−u²)` and the ring `u²·e^(1−u²)` are Gaussian derivatives written out. OKLab after B. Ottosson (2020).

- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
