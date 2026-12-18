# Aurora

Curtains of light that hang across the top of a section and sway: bright, folded hems, fine vertical rays and
a body that fades upward, flaring in patches. In a dark theme they glow; in a light theme they turn into ink.

## What it draws

Three folds move with different slopes and phases. A broad noise field bends the hems. A second, stretched field modulates ray height. `rays` controls that variation independently of the lower edge. Each fold has a bright core, a taller veil above it and a short falloff below it. The vertical scale follows the height of the section even in portrait orientation.

The folds contribute to one coverage-weighted position on the OKLab ramp. The shader converts that color to linear RGB once per pixel.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 2–8 token variables | `--color-graphic-3`, `--color-info`, `--color-graphic-1` | — | The ramp: first color at the hems, last at the top |
| `amplitude` | 0–1 | 0.5 | `pointer`, `scroll`, `intro` | How far the hems fold and the curtains sway |
| `softness` | 0–1 | 0.35 | — | Softness of the hems' lower edge: 0 is a sharp corona edge, 1 a haze |
| `height` | 0.1–1 | 0.6 | `scroll`, `intro` | How far the curtains reach above their hems |
| `reach` | 0–1 | 0.5 | — | How much a fine pointer lifts the hems near it |
| `rays` | 0–1 | 0.5 | — | Variation in ray height. Set to 0 for broad folds alone |
| `speed` | 0–2 | 0.5 | — | How fast everything drifts |

## Budget

T1 generator, one pass. Set `speed={0}` to stop the automatic sweep. A fine pointer can still lift the folds unless `reach={0}`. The still is at 1.2 s and the initial offset is 3 s. Check the whole stack when adding finish layers.

## Bindings

- `height` ← `intro`: the curtains rise as the canvas first shows (story `RiseOnIntro`).
- `amplitude` ← `scroll`: they swing harder as the section passes through.
- `amplitude` ← `pointer`: they fold as the pointer crosses. `reach` lifts the hems under a fine pointer without
  any binding; under reduced motion and on touch there is no lift.

## Light theme

In light mode the ink treatment blends the ramp's lightness toward 0.81 with coverage up to 74%. In dark mode accumulated light uses a tanh tone curve to retain detail at overlaps.

## Accessibility

A canvas without a label is decorative. Reduced motion holds the still and ignores pointer lift. Let the copy occupy its own space below the canvas. Test long Korean titles at 360 px without assuming the lowest fold is fixed.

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
