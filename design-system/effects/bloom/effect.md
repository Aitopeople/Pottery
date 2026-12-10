# Bloom

Light from the bright parts of the layers below spills softly into their surroundings, the way a bright
light glows through a lens. It makes neon, stars and highlights feel lit rather than painted.

## What it does to what is below

A gather: the layers below render to a mipmapped texture, and this layer reads it five times. One read at
level 0 is the sharp image. Four reads of the mip chain make a wide, soft blur without any blur pass: levels
3–6 of the full-resolution texture, which are levels 2–5 of a half-resolution field, the cheap bloom the
README's budget table names. `radius` moves all four up by up to one level, so the glow reaches about twice as
far. The four levels are summed, not averaged: each is the same light spread wider, and averaging them would
divide a small light's glow by the area it spreads over until nothing shows.

The summed glow keeps only light above `threshold` (Rec. 709 luminance in linear light), with a quadratic soft
knee 0.1 wide so there is no ring where it crosses the threshold. The threshold applies to the blurred light,
not to the sharp image: one gather cannot threshold its input before the mipmaps are built. So a small bright
light and a large dim area can glow alike. The glow is added to the sharp image in linear light, times
`intensity`, and where the layers below are transparent it still shows, as light over the page.

Added light can go above 1. Put `tone` with a `tonemap` above bloom to bring it back smoothly instead of
clipping (the `ToneMapped` story).

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `intensity` | 0–3 | 1 | `scroll`, `intro`, `pointer` | How much glow is added |
| `threshold` | 0–1 | 0.1 | — | Luminance below which nothing glows |
| `radius` | 0–1 | 0.5 | — | How far the glow reaches: up to one mip level wider |

## Budget

Gather, tier T2: five texture reads per pixel, a pass that renders the layers below to a mipmapped texture (2
passes alone or over a generator) and `generateMipmap` on that texture every frame the layers below change. The
tier is T2 for the mipmap chain, measured at about twice a generator's cost on a GPU (`composite.mipBloom`), so a
viewport holds no other T2 layer with it. A warp directly above it adds a pass (README, rule 3). Static over a
static field unless `intensity` is bound. On SwiftShader at 1280×720, over a test field that costs 2.6–3.2× the
baseline alone, the field and this effect measured 41–49× the baseline in its 2 passes, most of it the mipmap
chain of a full-resolution float texture; within T2's 64× (two runs, each frame read back as for the baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. Glow around light shapes lowers the contrast
of anything drawn into the canvas next to them; keep text on its own surface in front of the canvas. Under
reduced motion bound values take their end value, so nothing moves.

## Use it

- Over `neon`, `starfield`, `light-rays` or bright dots, so light sources glow.
- With `tone` (`tonemap="aces"`) above it for strong glows that roll off instead of clipping.
- `intensity` bound to `intro` for a glow that rises as the section appears.

## When not to use

- On a canvas that already has a gather: two gathers cost a third pass and the 3-pass budget.
- In a viewport that already has a T2 layer: the budget allows one.
- Over a field that is bright everywhere: everything glows, contrast drops, and the picture looks washed out.
  Raise `threshold` or use a darker field.
- As a blur: it adds light and never removes the sharp image.

## Sources

Written for Pottery: mip-chain bloom (summing a mipmapped field's coarse levels in place of separable blur
passes), a common real-time technique, with the quadratic soft-knee threshold common in real-time renderers.
It does not call `composite.mipBloom`, whose fixed weights average the levels of a half-resolution field.

- Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014 (bloom from a chain of downsampled levels): https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/
- Jasper Flick, "Bloom" (Catlike Coding; the quadratic soft-knee threshold explained): https://catlikecoding.com/unity/tutorials/advanced-rendering/bloom/
