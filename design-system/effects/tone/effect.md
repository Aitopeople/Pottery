# Tone

Corrects the layers below the way a photo editor's basic panel does: exposure, contrast and saturation, with
an optional tone map for light that was added past white. Use it to grade a stack into one mood, or to bring
`bloom` or additive layers back into range.

## What it does to what is below

On the straight color below, in this order:

1. **Exposure** multiplies linear light by `2^exposure`: +1 is one stop, twice the light.
2. **Tone map** (`tonemap`, optional) brings light above 1 back into 0–1 with a curve instead of clipping:
   `reinhard` is the softest, `tanh` keeps more mid-tone contrast, `aces` is filmic (`finish.tonemap`).
3. **Contrast** scales OKLab lightness around 0.6 (the lightness of an sRGB mid grey), so mid tones stay put
   while shadows and highlights move apart.
4. **Saturation** scales OKLab chroma (`a`, `b`): 0 leaves perceptual lightness only, 2 doubles the chroma.

Working in OKLab keeps hues where they are. The coverage below is kept; where nothing is below, it draws
nothing. At the defaults (0, 1, 1, `none`) it changes nothing.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `exposure` | −3–3 (stops) | 0 | — | Brighter or darker, in camera stops |
| `contrast` | 0–2 | 1 | — | 0 is flat mid grey, 1 unchanged, 2 strong contrast |
| `saturation` | 0–2 | 1 | — | 0 is grey, 1 unchanged, 2 twice the chroma (may leave the sRGB gamut, then clips) |
| `tonemap` | `none`, `reinhard`, `tanh`, `aces` | `none` | — | The curve for light above 1. Compile time: changing it recompiles |

## Budget

Pointwise, tier T0: on its own it renders once. Two OKLab conversions and at most one tone curve per pixel
(`color.oklab` 1.9×, `finish.tonemap` 1.1× the baseline in `std/costs.ts`), folded into the shader of the layers
below; no pass of its own. On SwiftShader at 1280×720, over a test field that costs 2.6–3.2× the baseline alone,
the field and this effect measured 3.5–4.7× the baseline, 4.7–6.0× with `aces` (two runs, each frame read back as
for the baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. It does not move. Raising exposure or
contrast behind text can push it under its contrast minimum: `pottery verify` measures it
(`text-over-effect`).

## Use it

- Once, at the top of a stack, to grade everything below together.
- Right above `bloom` or layers blended with `add`, with a `tonemap`, so bright overlaps roll off instead of
  clipping to flat white (the plan's "silk and chrome" look is `silk` + `bloom` + `tone`).

## When not to use

- Inside a stack, once per layer: grade once, at the top, or the corrections fight.
- To fix a token color that is wrong: change the token.
- Tone mapping a stack that never goes above white: the curve only darkens it.

## Sources

Written for Pottery. Exposure as a power of two in linear light (photographic stops); contrast and
saturation on OKLab after Björn Ottosson, "A perceptual color space for image processing" (2020); the tone
curves are the standard chunk's (ACES fit by Krzysztof Narkowicz, 2016).

- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
- Krzysztof Narkowicz, "ACES Filmic Tone Mapping Curve" (2016): https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/
