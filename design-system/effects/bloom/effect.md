# Bloom

Light from the bright parts of the layers below spills softly into their surroundings, the way a bright
light glows through a lens. It makes neon, stars and highlights feel lit rather than painted.

## What it does to what is below

A gather with an inline image (README, "A gather's input"): the layers below are drawn twice. Into this
layer's own pass they are drawn sharp, as the image the glow is added to. Into a half-resolution field they are
drawn through a prefilter that keeps only light above `threshold` (Rec. 709 luminance in linear light, with a
quadratic soft knee 0.1 wide, so there is no ring where it crosses the threshold), and the field's mipmaps are
built from that. Two reads of the field's mip chain, two levels apart, make a wide, soft blur without any blur
pass. Each is a trilinear read between two levels, so the two cover four: levels 2–5 of the half-resolution
field (3–6 of the canvas). `radius` moves both reads up by up to a level and a half, so the glow reaches almost
three times as far. The levels are summed, not averaged: each is the same light spread wider, and averaging them
would divide a small light's glow by the area it spreads over until nothing shows.

Because the threshold applies before the blur, a wide dim area does not glow; only light above the threshold
spreads. The glow is added to the sharp image in linear light, times `intensity`, and where the layers below are
transparent it still shows, as light over the page.

Added light can go above 1. Put `tone` with a `tonemap` above bloom to bring it back smoothly instead of
clipping (the `ToneMapped` story).

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `intensity` | 0–3 | 1 | `scroll`, `intro`, `pointer` | How much glow is added |
| `threshold` | 0–1 | 0.1 | — | Luminance below which nothing glows |
| `radius` | 0–1 | 0.5 | — | How far the glow reaches: up to a mip level and a half wider |

## Budget

Gather, tier T2: two reads of a half-resolution field per pixel, a pass that draws the layers below into that
field (2 passes alone or over a generator), `generateMipmap` on it every frame the layers below change, and the
layers below drawn a second time, sharp, in this layer's pass (1 + 0.5² of their work). A warp directly above it
adds a pass (README, rule 3); over another gather the layers below render to a full-size texture first, one pass
more, reported in `Plan.warnings`. Static over a static field unless `intensity` is bound. It is the viewport's
one T2 layer.

`pottery verify` measures 10.8× the baseline pass in the `Default` story (quartiles 9.4–13.3; T2 allows 32×,
T1 8×), 10.5–11.6× across its stories. Drawn into a full-resolution texture with the threshold after the blur
it measured 16.1×. The half-resolution field samples the layers below at its own pixel centres, so a light a pixel
or two wide (a star) can fall in or out of the field between frames and its glow flicker; over `starfield` the
filmstrip showed no flicker, but it was not watched frame by frame.

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. Glow around light shapes lowers the contrast
of anything drawn into the canvas next to them; keep text on its own surface in front of the canvas. Under
reduced motion bound values take their end value, so nothing moves.

## Use it

- Over `neon`, `starfield`, `light-rays` or bright dots, so light sources glow.
- With `tone` (`tonemap="aces"`) above it for strong glows that roll off instead of clipping.
- `intensity` bound to `intro` for a glow that rises as the section appears.

## When not to use

- On a canvas that already has a gather: the layers below then render to a full-size texture first, four passes in all, over the 3-pass budget.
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
