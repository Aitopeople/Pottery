# Bloom

Light from the bright parts of the layers below spills softly into their surroundings, the way a bright
light glows through a lens. It makes neon, stars and highlights feel lit rather than painted.

## What it does to what is below

First extract light with Rec. 709 luminance in linear RGB, before building a half-resolution mip chain. `threshold` sets the cutoff. `knee` softens its transition without exceeding the threshold.

The sharp source also supplies the local highlight. The broader halo combines a 4×4 centre and four extensions along its axes. Neighbouring texels share a linear lookup. Smooth weights taper at the edges and the normalized filter keeps a uniform field uniform. The chosen levels account for render scale so the radius follows CSS pixels.

The sharp source runs inline in the final pass. Add the glow to it in linear light, then use `tone` with a tonemap if bright highlights clip. At `intensity={0}` the result is the sharp source.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `intensity` | 0–3 | 1 | `scroll`, `intro`, `pointer` | How much glow is added |
| `threshold` | 0–1 | 0.1 | — | Luminance cutoff for the glow |
| `knee` | 0–0.5 | 0.08 | — | Width of the soft transition around the cutoff |
| `radius` | 0–1 | 0.5 | — | Blend and spread of the broad halo relative to the tight glow |

## Budget

T2 gather. Over a generator it takes two passes. At positive intensity the halo takes eight texture reads, four for the centre and four for the sides. The local highlight uses the sharp inline source. A previous gather or an expensive generator can raise the total. Measure the composition. Check thin moving highlights at the target resolution since the glow starts at half size.

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. Glow around light shapes lowers the contrast
of anything drawn into the canvas next to them; keep text on its own surface in front of the canvas. Under
reduced motion bound values take their end value, so nothing moves.

## Use it

- Over `neon`, `starfield`, `light-trails` or bright dots, so light sources glow.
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
