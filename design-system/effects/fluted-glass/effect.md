# Fluted glass

Reeded glass over the layers below: what is behind is seen through a pane of parallel half-cylinders, each flute
bending the view toward its own centre line, with a little color split at the flute edges and a soft highlight on
each flute. An architectural, calm finish over a gradient or a field.

## What it draws

Across each flute (`size` px wide, at `angle`), a half-cylinder's slope `x / √(r² − x²)`, kept finite at the seam,
shifts where the layer below is sampled, scaled by `refraction`. Red and blue are sampled a little further and
nearer than green (`dispersion`). Each flute gets a narrow highlight on one side and a darker seam where it meets
the next (`highlight`). The layers below render to a texture first, which the glass reads.

Split: a gather. Techniques: refraction by a height-field slope, chromatic dispersion.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `size` | 6–400 | 36 | — | Flute width in CSS px |
| `angle` | −90–90 | 0 | — | 0: vertical flutes; 90: horizontal |
| `refraction` | 0–2 | 0.5 | `scroll`, `intro`, `pointer` | How far each flute bends the view; 0 is clear glass |
| `dispersion` | 0–0.5 | 0.12 | — | Red/blue split at the flute edges |
| `highlight` | 0–1 | 0.3 | — | The highlight and seam strength |

## Budget

Gather, tier T2: the layers below render to a texture (one pass), the glass reads it three times per pixel in the
screen pass (two passes in all). It moves only when what is below moves or `refraction` is bound. Put `mask` on
it with a shape (`shape-rounded-box`) to glaze only a card or a window at no extra pass.

Under `prefers-reduced-transparency` the plan asks for glass to give way to an opaque fill; the runtime marks the
canvas (`data-reduced-transparency`) but does not yet swap this layer, so keep text off the glass.

## Accessibility

The glass blurs what is below; never put it over content that must be read. Text on top of the glass (a card on
it) must meet contrast against the refracted field, which `pottery verify` checks.

## Use it

- Over a soft gradient or a mesh field on a hero, with the heading on a card in front.
- Confined to a panel or a card with `mask`.

## When not to use

- Over text, images people must recognise, or UI: the flutes make them unreadable.
- With another T2 layer in the same viewport (`liquid-metal`, `trail`): the budget allows one.
- For frosted (blurred) glass: CSS `backdrop-filter: blur()` is cheaper and blurs real page content.

## Sources

Written for Pottery: refraction through a height field's slope is standard optics (Snell's law, small-angle
approximation). No code was copied. The name and the look (what is below seen through a pane of flutes) are
those of the fluted-glass filters listed in `docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md`
§1.3 and §6 (Paper Shaders' fluted-glass, Apache-2.0); none of their code or constants was taken, and this one
is simpler: one flute profile, no blur.

- Snell's law (refraction): https://en.wikipedia.org/wiki/Snell%27s_law
