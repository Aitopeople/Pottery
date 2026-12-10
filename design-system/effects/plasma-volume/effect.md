# Plasma volume

Glowing sheets of plasma twisting away into depth, like looking into a reactor or a nebula. The most energetic
generator in the catalog. In a dark theme it glows; in a light theme it is drawn as ink.

## What it draws

A ray per pixel takes up to 40 steps through a gyroid, sin(x)·cos(y) + sin(y)·cos(z) + sin(z)·cos(x), drifting
toward the viewer. Where the gyroid is near zero it forms thin sheets. Each step is as long as the distance to the
nearest sheet allows (short near a sheet, long between sheets), so thin sheets are never stepped over, and adds
the sheet's glow, a squared Lorentzian of the field value, weighted by a soft tube along the ray and fading with
depth. The volume is twisted by turning the ray's frame with depth (a second-order rotation per step, no
trigonometry in the loop). The color mixes the first two `colors` by which side of a sheet the step is on and
moves toward the third with depth. The sum is tone mapped with `tanh` and gathered into a soft orb around
`center`, so it fades out well before the canvas edges. Each ray starts at a depth jittered by interleaved
gradient noise, so the steps do not show as bands.

Split: generator only. Techniques: volume accumulation with distance-adaptive steps, gyroid field, tanh tone
mapping.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 1–3 token variables | `--color-graphic-1`, `--color-graphic-2`, `--color-graphic-3` | — | Two sides of the sheets, and the color of the depths |
| `density` | 0–1 | 0.5 | `scroll`, `intro` | Thickness and brightness of the sheets: thin filaments to a dense glow |
| `twist` | −1–1 | 0.4 | `pointer`, `scroll` | How much the volume corkscrews with depth; negative turns the other way |
| `center` | each axis −0.5–1.5 (canvas uv, y up) | `[0.5, 0.7]` | — | Where the orb sits; above the middle by default so copy fits below |
| `speed` | 0–2 | 0.5 | — | How fast the sheets flow toward the viewer |

## Budget

Generator, tier **T2**: up to 40 marching steps are too many for a full-resolution pass (T1 allows 24 loop steps; T2
64), so the field renders at half resolution into its own pass and is upscaled: two passes. Measured on
SwiftShader at 1280×720, field and composite together: about 15–16× the baseline (T2 allows 64×). In
`pottery verify` on this machine's GPU it measured T1, below the declared T2. At most one T2 layer per viewport.
The still is at 1.2 s with a 4 s `firstFrameOffset`.

## Bindings

- `density` ← `scroll` or `intro`: the volume thickens as the section passes through, or as it first shows.
- `twist` ← `pointer` (`axis: "x"`): the volume winds one way or the other as the pointer crosses; it rests at
  `to[0]` without a pointer.
- `twist` ← `scroll`: it winds up while scrolling.

## Light theme

`themes: { light: "ink" }`. In a light theme the same light is drawn as ink: its own hue, deepened, with
1 − e^(−1.6·luminance) as coverage (at most 80 %), so the densest sheets read as dark, saturated strokes on the
page. In a dark theme it is light, with alpha a little below the light so it adds to the page.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still and
the pointer does not twist it. Its brightest part is the orb around `center`; the hero story keeps the copy
below it and passed `text-over-effect` in light, dark, reduced motion and at 360 px.

## Use it

- A dark launch hero or a section about speed, power or infrastructure, the copy below the volume.
- With `grain` above it; `bloom` makes the sheets burn but is a second T2 field, so only with nothing else T2
  in view.

## When not to use

- With copy over the orb: in the dark theme it is the brightest thing on the page.
- Next to another T2 layer in the same viewport.
- For a calm or trustworthy tone (finance, health, legal): it reads as energy and spectacle.
- On app screens or low-end phones above the fold.

## Sources

The gyroid after A. Schoen, "Infinite periodic minimal surfaces without self-intersections" (NASA, 1970);
emission accumulation with distance-adaptive steps as in the volume rendering and sphere tracing literature
(J. Hart, "Sphere tracing", 1996); interleaved gradient noise after J. Jimenez (SIGGRAPH 2014); tanh tone
mapping. Written for Pottery. The technique (a twisted volume of glowing sheets, tone mapped) was named by
watching existing plasma backgrounds listed in `docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md`
§6; no code was taken from them.

- Alan Schoen, "Infinite periodic minimal surfaces without self-intersections", NASA TN D-5541, 1970: https://ntrs.nasa.gov/citations/19700020472
- John Hart, "Sphere tracing: a geometric method for the antialiased ray tracing of implicit surfaces", The Visual Computer 1996: https://doi.org/10.1007/s003710050084
- Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014 (interleaved gradient noise): https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/
