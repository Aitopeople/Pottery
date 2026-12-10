# Aurora

Curtains of light that hang across the top of a section and sway: bright, folded hems, fine vertical rays and
a body that fades upward, flaring in patches. In a dark theme they glow; in a light theme they turn into ink.

## What it draws

Three curtains, back to front. Each hangs from a hem that swoops with a low-frequency simplex drift, a slow
sine of its own and a slope that differs per curtain; the curtain's x is swayed by the same simplex. Above the hem a bright
band fades into a body that reaches `height` and fades out with a smootherstep. One simplex field stretched tall and
shared by the curtains makes irregular rays, with a fine sine of each curtain's own laid over it; a slower sine makes bright and dim stretches. The hue runs along
a ramp of `colors` in OKLab, shifting along the curtain and climbing toward the last color at the top; the
curtains' ramp positions are averaged by coverage and the color is converted once per pixel.

Split: generator only. Techniques: sine curtains (`pattern.ribbon`'s curtain written inline with a softness of
its own), simplex sway, OKLab ramp, light combined like screen.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 2–8 token variables | `--color-graphic-3`, `--color-graphic-2`, `--color-graphic-1` | — | The ramp: first color at the hems, last at the top |
| `amplitude` | 0–1 | 0.5 | `pointer`, `scroll`, `intro` | How far the hems fold and the curtains sway |
| `softness` | 0–1 | 0.35 | — | Softness of the hems' lower edge: 0 is a sharp corona edge, 1 a haze |
| `height` | 0.1–1 | 0.6 | `scroll`, `intro` | How far the curtains reach above their hems |
| `reach` | 0–1 | 0.5 | — | How much a fine pointer lifts the hems near it |
| `speed` | 0–2 | 0.5 | — | How fast everything drifts |

The default colors are the graphic tokens, which do not change with the theme: green to sky to blue. The plan
calls the hem softness `blend`; every layer already has a `blend` prop (its blend mode), so here it is `softness`.

## Budget

Generator, tier T1, one pass at full resolution. Measured on SwiftShader at 1280×720: about 15× the baseline
(T1 allows 16×; 13–17× across runs, so close to the limit). Pixels below the lowest a hem can reach return before
any noise, so the empty lower part of a hero costs almost nothing. In `pottery verify` on this machine's GPU it
measured T1. It reads `time` and the pointer, so it runs at 30 fps, 60 while a fine pointer is over the page. The
still is at 1.2 s with a 3 s `firstFrameOffset`.

## Bindings

- `height` ← `intro`: the curtains rise as the canvas first shows (story `RiseOnIntro`).
- `amplitude` ← `scroll`: they swing harder as the section passes through.
- `amplitude` ← `pointer`: they fold as the pointer crosses. `reach` lifts the hems under a fine pointer without
  any binding; under reduced motion and on touch there is no lift.

## Light theme

`themes: { light: "ink" }`. Light added to a white page would vanish, so in a light theme (`c.dark` 0) each
curtain is drawn as ink instead: the same color a little darker and richer, with its coverage as alpha (at most
62 %), combined over the page. In a dark theme the color is pushed past 1 and tone mapped (`tanh`), with alpha
kept below the light so it adds to the page rather than covering it.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still and
the pointer does not lift the hems. The canvas draws nothing below its hems, so copy placed below them sits on
the page background: the hero story passed `text-over-effect` in light, dark, reduced motion and at 360 px.

## Use it

- At the top of a dark hero or a launch page, the copy below the hems.
- With `grain` above it for a filmic finish, or `vignette` to close the corners.

## When not to use

- With text over the hems: in the dark theme they are the brightest part of the page.
- On a section that is light in a dark theme (an inverse panel): the glow assumes a dark page below it.
- More than once per page: two auroras read as a pattern, not a sky.
- On app screens: it moves constantly and draws the eye from the task.

## Sources

Simplex noise after K. Perlin (2001) as explained by S. Gustavson, "Simplex noise demystified" (2005); OKLab
after B. Ottosson (2020); tanh tone mapping. The technique (curtains hanging from noisy hems, screen-combined,
a vertical body) was named by watching existing aurora backgrounds listed in
`docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` §6; no code was taken from them.

- Stefan Gustavson, "Simplex noise demystified" (2005): https://github.com/stegu/perlin-noise/blob/master/simplexnoise.pdf
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
