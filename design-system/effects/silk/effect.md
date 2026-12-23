# Silk

A sheet of satin folding slowly under a studio light: long folds on a diagonal, a soft-box highlight streaking
along them and a rim of reflected light at their edges. The colors are the dye; the light decides how deep or
pale the cloth reads, so it is dark satin in a dark theme and pale satin in a light one.

## What it draws

A repeated sine warp folds the plane: up to eight steps, each moving x by a sine of y and y by a cosine of x at
a rising frequency (×1.55 per step) and falling amplitude. The Jacobian of the warp is carried through the loop
by the chain rule, so the surface normal is exact without sampling the pattern three times. The height is a broad
swell plus a finer crease; its gradient, taken back from the stretched, rotated space to the screen, gives the
normal.

The normal is lit by a soft box above, moved sideways by `light`: a wrapped diffuse term, a one-dimensional
Kajiya-Kay highlight that reads only the slope across the folds (satin reflects along its threads, so the
highlight is a streak along a fold), a top-to-bottom studio ramp read with the reflected view ray, a Schlick
Fresnel rim and a cheap occlusion from the height itself. The dye drifts along the folds through a ramp of
`colors` in OKLab; only its hue and chroma are used, and the light sets the lightness.

Split: generator only, one full-resolution pass. Techniques: repeated trigonometric warp with an analytic
Jacobian, anisotropic (Kajiya-Kay) highlight, Schlick Fresnel, OKLab hue.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 1–8 token variables | `--color-primary`, `--color-info` | — | The dye, drifting along the folds. One color reads as one material |
| `detail` | 1–8 | 5 | — | Warp steps: 1–2 are broad swells, 8 is crushed charmeuse. A loop of 8 gated at runtime, so changing it does not recompile |
| `scale` | 0.5–2.5 | 1 | — | Size of the folds: higher is finer |
| `sheen` | 0–1 | 0.6 | `pointer`, `scroll`, `intro` | Strength of the highlight and the rim |
| `light` | −1–1 | −0.5 | `pointer`, `scroll` | Where the soft box sits, left to right |
| `speed` | 0–1.5 | 0.3 | — | How fast the cloth moves |

## Budget

Generator, tier **T1**: one pass at full resolution. Measured on SwiftShader at 1280×720 as the canvas's compiled
pass: about 10× the baseline at `detail` 5 (9.7× and 10.1× in two sets of three runs) and 11.8× at 8; T1 allows
24× on this scale. Each warp step is four sines and cosines, about 0.7×. The two highlights share one `exp` and the Fresnel
term is multiplied out; without that the same shader measured 10.6× and 14.2× at full resolution.

The plan lists silk as T2, a half-resolution field and a composite: 6.7× on SwiftShader, at the price of a second
pass, the viewport's one T2 slot and three of the page's eight cost points, and the highlights along the folds,
a pixel or two wide, go soft when upscaled. At T1 it stays sharp, costs one point, and leaves the T2 slot to
`bloom`, so the plan's own "silk and chrome" look (`silk` + `bloom` + `tone`) fits the budget in two passes. It
reads `time`, so it runs at 30 fps. The still is at frame 0 with a 6 s `firstFrameOffset`, where the folds already
cross the canvas.

## Bindings

- `light` ← `pointer` (x): the soft box follows the pointer across the cloth (story `PointerLight`). On touch and
  under reduced motion it rests at `to[0]`.
- `sheen` ← `intro`: the cloth catches the light as the canvas first shows.
- `sheen` or `light` ← `scroll`: the light travels as the section passes through.

## Light theme

It draws for both themes from `c.dark` with no recompile. In a dark theme the cloth is deep: shadows near black,
the dye showing in the lit folds (OKLab L 0.05–0.6) and a cool white sheen on top. In a light theme it is pale:
the dye as a tint (L 0.64–0.99), highlights to white. It declares `themes: { light: "own" }`, not `"ink"`: the
cloth is opaque in both themes, so there is nothing to turn into ink.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still and
the light does not follow the pointer. The highlights are the brightest part of the page in the dark theme: text
over the cloth needs a scrim. The hero story puts the scrim token behind its copy (`from-scrim`, a gradient); without
it the heading measured 2.3:1 over a highlight in the dark theme, with it 12.7:1. It passed `text-over-effect` in
light, dark, reduced motion and at 360 px.

## Use it

- Behind the heading of a product page for fabric, fashion, cosmetics or anything sold on touch and finish.
- As a full-bleed band between sections, with no text over it.

## When not to use

- With text directly over the cloth and no scrim: the moving highlights cross any line of text.
- Stacked with another heavy T1 generator (`aurora`, `starfield`) on a canvas that has to stay within T1: together
  they take about 4 ms on a weak integrated GPU, past T1's 3.2.
- On app screens or dashboards: it is a mood, not information, and it keeps moving.
- When the brand is flat and graphic: the cloth is photographic in feel and clashes with flat illustration.

## Sources

The repeated sine warp follows the domain-warping idea as I. Quilez explains it ("Domain warping",
iquilezles.org/articles/warp); the Jacobian is the chain rule written out. Fresnel after C. Schlick, "An
inexpensive BRDF model for physically-based rendering" (1994). The anisotropic highlight after J. Kajiya and
T. Kay, "Rendering fur with three dimensional textures" (1989), reduced to one dimension. OKLab after B. Ottosson
(2020). The look was named from the silk and liquid-chrome backgrounds listed in
`docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` §5. No code was taken from them, and the
approach differs: they take the normal by finite differences and add a mipmapped bloom field; this one computes
the normal analytically and has no bloom.

- Inigo Quilez, "Domain Warping": https://iquilezles.org/articles/warp/
- Christophe Schlick, "An Inexpensive BRDF Model for Physically-based Rendering", 1994: https://doi.org/10.1111/1467-8659.1330233
- James Kajiya and Timothy Kay, "Rendering fur with three dimensional textures", SIGGRAPH 1989: https://doi.org/10.1145/74333.74361
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
