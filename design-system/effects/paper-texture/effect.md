# Paper texture

A still sheet of paper in a token color: fine grain, short curled fibers scattered over it and up to four folds,
each a crease with a lit side, a shaded side and a thin bright ridge. It does not move: the canvas draws it once
and runs no frame loop.

## What it draws

Everything is measured in CSS px, so the texture keeps its size on any canvas, and everything is a small change of
OKLab lightness around `color`, so the sheet stays its token color.

- **Grain**: two scales of value noise (1.7 and 5 px), centred on zero.
- **Fibers**: thin ridges of value noise stretched along three directions (`1 − |2n − 1|`, raised to the sixth
  power), bent by a slow warp shared by the three so they curl, and kept only where a slow mask lets them through,
  so they lie scattered. They sit a little darker than the sheet, as under a raking light.
- **Folds**: lines across the sheet at places and angles from the seed, alternating near vertical and near
  horizontal. Across a fold the side facing the light (upper left) is lifted and the other shaded, both fading over
  about 140 px; on the crease itself a thin bright ridge with a shadow line beside it.

On a dark sheet the same change reads stronger, so it is scaled down to 70 % there.

It reads nothing that changes (`Ctx.time`, `pointer`, `progress`, `reveal`) and has no `cpu` step, so the compiler
marks it as not animated and the canvas renders it once. For the same reason it takes no bindings and no intro
reveal (`reveal: "none"`).

Split: generator only. Techniques: value noise, ridged and stretched noise for fibers, a shared domain warp, fold
profiles from a signed distance, OKLab lightness.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `color` | a token variable | `--color-surface-subtle` | — | The sheet's color |
| `grain` | 0–1 | 0.5 | — | Strength of the fine grain |
| `fibers` | 0–1 | 0.5 | — | Strength of the fibers |
| `folds` | 0–4 | 2 | — | Folds across the sheet. A loop of 4 gated at runtime, so changing it does not recompile |
| `crease` | 0–1 | 0.5 | — | How strongly the folds shade and catch the light |
| `scale` | 0.5–2 | 1 | — | Size of the grain and fibers: higher is coarser |

The default is `--color-surface-subtle` rather than `--color-surface`: on a pure white sheet the texture could only
shade, never lift, and half of it would be lost.

## Budget

Generator, tier **T0**: one pass, rendered once, no frame loop. Measured on SwiftShader at 1280×720, the one render
is about 22× the baseline (about 25 ms there), paid once when the canvas first shows and again on a resize or a
theme change; a T0 effect has no per-frame budget. verify reports a measured T1 for it because it times frames;
with no frame loop there is nothing to time per frame.

## Bindings

None. A bound prop would make the canvas run a frame loop, and paper does not move. To fade the sheet in, put it
under a `reveal` layer.

## Light theme

It draws the same in both themes: the token color with its texture. `--color-surface-subtle` is a light-dark token,
so the default sheet is a pale gray in a light theme and a near-black card stock in a dark one.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. It never moves, so reduced motion changes
nothing. The texture changes lightness by a few percent, so text sits directly on it: the stories measured 5.8:1
for the subtle body text and 13–15:1 for the rest, and passed verify in light, dark, reduced motion and at 360 px.

Its token poster is one flat color. verify counts an area of three colors or fewer as blank, so a panel of plain
paper with nothing on it fails its context-loss check even though the poster shows; the panel stories carry a line of
text, as paper usually does.

## Use it

- Under editorial content, notes, journals, invitations or certificates, where a printed feel helps.
- As a card or section ground in a warm brand, with `color` set to a cream token such as `--color-warning-subtle`.
- With `blend="multiply"` and some opacity over another layer, to print that layer onto paper.

## When not to use

- Under dense data, tables or forms: the texture adds noise where precision is the point.
- Behind small or light text on a dark sheet: the texture lowers already low contrast further.
- Where the brand is flat, glassy or technical: paper reads as craft and nostalgia.
- Stacked with `grain` at full strength: two grains on top of each other turn muddy.

## Sources

Value noise and ridged noise as I. Quilez explains them (iquilezles.org/articles/morenoise); the shared domain warp
after his "Domain warping" (iquilezles.org/articles/warp). The look (grain, fibers, folds) was named from the paper
textures listed in `docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` §1.3 (Paper's
paper-texture, which also has crumples and drops and lights a normal); no code was taken from it, and this one is
simpler: no normal, only lightness. OKLab after B. Ottosson (2020).

- Inigo Quilez, on value noise and its derivatives: https://iquilezles.org/articles/morenoise/
- Inigo Quilez, "Domain Warping": https://iquilezles.org/articles/warp/
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
