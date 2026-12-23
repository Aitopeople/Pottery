# Aurora volume

Two curtains of light standing one behind the other in a night sky: they fold, overlap and shrink toward the
horizon, with bright pleated hems, soft rays and a faint haze below. In a dark theme they glow; in a light theme they are drawn
as ink. [`aurora`](../aurora/effect.md) is the flat, cheaper version.

## What it draws

The camera looks up from the ground. Each curtain is a winding line on the ground stretched upward, and all of its
light sits between two altitudes. A ray per pixel climbs through that range in up to 20 steps, long between the
curtains and short near them. The ground is sheared sideways before the line is bent, so a curtain can turn back
over itself and one pixel can cross it more than once.

Along each step the light of a curtain is integrated exactly for a straight crossing of its profile, (1 − u²)²,
instead of being sampled at points. That is what keeps contour lines and moiré out with so few steps. The altitude
and the rays are read at the middle of that light.

The first color is brightest at the hem, the second in the body and the third at the top. Slow value noise lights
the curtain in patches along its length and two finer octaves draw the rays. A pixel sees a stretch of the curtain
through its thickness, and rays finer than that stretch average out: a curtain seen at a slant is smooth, one seen
edge-on keeps its rays. A thin haze around both curtains glows on the sky below their hems. The sum is tone mapped on its brightest channel so the color holds.

Split: generator only. Techniques: volume accumulation, analytic integration per step, domain shear, tanh tone
mapping.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 1–3 token variables | `--color-glow-3`, `--color-info`, `--color-glow-1` | — | Hem, body and top of the light |
| `height` | 0.1–1 | 0.6 | `scroll`, `intro` | How far the light reaches above the hems |
| `folds` | 0–1 | 0.7 | `pointer`, `scroll` | How far the curtains swing and turn back over themselves; 0 is nearly straight |
| `rays` | 0–1 | 0.6 | — | Contrast of the fine vertical rays; 0 leaves smooth veils |
| `haze` | 0–1 | 0.2 | — | Glow around and below the curtains; 0 leaves the sky between them empty |
| `brightness` | 0–2 | 1 | `scroll`, `intro` | Amount of light before tone mapping |
| `speed` | 0–2 | 0.5 | — | How fast the curtains drift |

## Budget

T2 generator: a half-resolution field and an upscale pass. About 27–31× the baseline pass on the CPU renderer
(T2 allows 48×), and 3.5 ms on a weak integrated GPU at 1280×720. Use only one T2 layer in the viewport. Set `speed={0}` to stop the drift. The still is at 1.2 s,
initial offset 3 s. For a T1 budget use `aurora`.

## Bindings

- `height` ← `intro`: the light climbs from the hems as the canvas first shows (story `RiseOnIntro`).
- `folds` ← `scroll`: the curtains fold harder as the section passes through.
- `folds` ← `pointer` (`axis: "x"`): they swing as the pointer crosses; without a pointer they rest at `to[0]`.
- `brightness` ← `scroll`: the sky dims as the section leaves.

## Light theme

The same light is drawn as ink: coverage is 0.88 × (1 − exp(−4.2 × luminance)) and the hue is normalized by
luminance, so the hems read as deep color and the tops as a pale wash.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still and the
pointer does not fold it. The hems move, so give copy its own space below the canvas rather than relying on a dark
gap between the curtains.

## Use it

- A dark launch hero or a chapter opener where the sky is the subject, the copy below the horizon.
- With `grain` or `vignette` above it. `bloom` is a second T2 field, so only with nothing else T2 in view.

## When not to use

- With text over the curtains: in the dark theme the hems are the brightest part of the page.
- Next to another T2 layer in the same viewport, or as a small accent; `aurora` does that for less.
- On a section that is light in a dark theme (an inverse panel): the glow assumes a dark page below it.
- On app screens or low-end phones above the fold.

## Sources

The idea of an aurora as a pattern on the ground times a brightness by altitude, marched through the sky, is from
O. Lawlor and J. Genetti, "Interactive Volume Rendering Aurora on the GPU" (2011). Emission accumulation follows
the volume rendering literature; OKLab after B. Ottosson (2020). Written for Pottery; no code was taken from them.

- Orion Lawlor, Jon Genetti, "Interactive Volume Rendering Aurora on the GPU": https://www.cs.uaf.edu/~olawlor/papers/2010/aurora/lawlor_aurora_2010.pdf
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
