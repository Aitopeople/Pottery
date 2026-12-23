# Flow field

Folds of color that flow and curl like ink in water or marbled paper. One level of warping gives soft marbling;
two give the deep, folded look.

## What it draws

Domain warping: fbm sampled at a point pushed by more fbm (`noise.warp1`), or pushed twice (`noise.warp2`), with
4 octaves per fbm. The warped value runs a ramp through `colors` in OKLab; the warp vectors themselves color the
folds, pulling toward the last color where the push is strongest and toward the second where the folds turn,
the way ink thins and gathers. A small lightness sheen follows the folds. The field drifts slowly with time.

Split: generator only. Technique: domain warping.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 2–8 token variables | `--color-decor-1-soft`, `--color-surface`, `--color-decor-1`, `--color-decor-2` | — | The ramp; the second color traces the turns, the last fills the strongest folds |
| `scale` | 0.5–4 | 1.6 | — | Size of the folds: larger is finer |
| `warp` | 0–3 | 1.4 | `scroll`, `intro`, `pointer` | How far the field is pushed; above 2 the folds tighten into knots |
| `levels` | 1–2 | 2 | — | Warp levels. Compile time: changing it recompiles |
| `speed` | 0–2 | 0.4 | — | How fast it drifts |

The default palette is the page's own surface among the decorative tokens, so the folds read as light and dark in
both themes. `text-fg` stays readable on every fold (each stop holds 7:1 or more); `text-fg-subtle` does not
(about 3.5:1 on the strongest folds), so keep secondary text off the field or pass the `-soft` tokens.
`--color-primary` folds look more vivid but fail body text in the dark theme (3.6:1): no token can change
that, since the color itself is too close to the text's. Put the copy on a scrim (`bg-scrim`, story
`VividHero`), or use them without text on top (story `DeepInk`).

## Budget

Generator, tier **T2**: one level of warping costs about 30× the baseline and two about 47× at full resolution
(`std/costs.ts`), above T1's 24×, and the compiler warns about `noise.warp1` and `noise.warp2` outside T2. The field
renders at half resolution into its own pass and is upscaled: two passes. Measured on SwiftShader at 1280×720,
field and composite together: about 15–19× the baseline with two levels, about 10–12× with one (T2 allows 96× on this scale).
In `pottery verify` on this machine's GPU it measured T1, below the declared T2. The still is at 1.2 s with a 6 s
`firstFrameOffset`.

Both levels render as a T2 field: a full-resolution warp does not fit T1 (one level at this effect's four octaves
is about 21× on its own). The page budget is another matter. With `levels={1}` the field and its composite stay
inside T1's 24×, so that configuration counts as T1 (`budgetWhen`): it costs 1 instead of 3 and does not take
the viewport's one T2 place, so it can sit under `bloom`. With two levels it is the one T2 layer of its viewport.
Drift reads `levels={1}` only as a literal; a computed value counts as T2.

## Bindings

- `warp` ← `scroll`: the folds tighten as the section passes through (story `ScrollBound`).
- `warp` ← `intro`: calm marbling that knots up as the canvas first shows.
- `warp` ← `pointer`: the folds tighten toward one side of the hero.

## Light theme

An opaque field: the token colors change with the theme.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still. The
hero story (copy over the middle of the field) passed `text-over-effect` in light, dark, reduced motion and at
360 px with the default palette.

## Use it

- A hero or a full-bleed section background, alone in its viewport.
- With `grain` above it (at full resolution, so it stays crisp) for a printed, marbled-paper look.

## When not to use

- With two levels, next to another T2 layer in the same viewport (`plasma-volume`, `bloom`): the page budget
  allows one.
- On a page that must run on low-end phones above the fold: it is the costliest kind of field; consider
  `mesh-gradient`.
- With fine detail expected inside the field: it is rendered at half resolution and upscaled.
- Behind body text with a palette that has a strong color among the last stops.

## Sources

Domain warping after Inigo Quilez, "Domain Warping" (iquilezles.org/articles/warp), through the standard
`noise.warp1`/`noise.warp2` chunks; OKLab after B. Ottosson (2020). The coloring by warp vectors follows the
same article's idea; the code is written for Pottery.

- Inigo Quilez, "Domain Warping": https://iquilezles.org/articles/warp/
- Inigo Quilez, "fBM": https://iquilezles.org/articles/fbm/
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
