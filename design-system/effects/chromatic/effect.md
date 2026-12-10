# Chromatic aberration

Splits red and blue apart toward the edges of the canvas, the way a cheap lens fails to bring every color to
the same point. A touch makes a field feel photographed; a lot reads as a glitch.

## What it does to what is below

Three reads of the layers below: red a little outward from `center`, green in place, blue the same distance
inward. The offset points away from `center` in aspect-correct space and grows with the distance from it,
`amount × r^falloff`, where `r` is 1 at the corners of a centered canvas; at `falloff` 0 it is the same
everywhere. Coverage is the largest of the three reads, so fringes show over the page too.

This is a gather, not a warp. The plan lists `chromatic` with the warps, but a warp returns one coordinate per
pixel and moves all three channels together; separating them needs three reads of what is below, which only
a gather may make. So the layers below render to a texture first, one extra pass.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `amount` | 0–0.04 | 0.008 | `scroll`, `intro`, `pointer`, `scroll-velocity` | Offset at the corners, as a share of the canvas's short side |
| `falloff` | 0–4 | 1.5 | — | How the offset grows from the center: 0 even, 1 linear, higher stays near the corners |
| `center` | 0–1 each | `[0.5, 0.5]` | — | Where the offset is zero, in canvas uv |

## Budget

Gather, tier T1: three texture reads per pixel plus the pass that renders the layers below to a texture (2 passes
alone or over a generator). A warp directly above it adds one more pass (README, rule 3). Static unless `amount`
is bound; bound to `scroll-velocity` it moves only while the page scrolls. On SwiftShader at 1280×720, over a test
field that costs 2.6–3.2× the baseline alone, the field and this effect measured 11.6–14.0× the baseline in its 2
passes, within T1's 16× (two runs, each frame read back as for the baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. Strong aberration blurs edges and can tire
the eyes: keep it at the edges (a `falloff` above 1) and away from text. Under reduced motion bound values
take their resting or end value, so nothing moves.

## Use it

- At a low `amount` over a starfield or a sharp field for a lens feel: `starfield` + `chromatic` with scroll
  speed driving it is the plan's "starfield warp" look.
- Bound to `scroll-velocity`, so fringes open on a fast scroll and close at rest.

## When not to use

- On a canvas that already has a gather: two gathers in one canvas cost a third pass and the 3-pass budget.
- Over text or UI drawn into the canvas: color fringes make letters hard to read.
- As a constant strong effect on a large hero: it reads as broken rather than styled.

## Sources

Written for Pottery: lateral chromatic aberration modelled as a radial, per-channel offset that grows toward
the edges, the usual screen-space approximation.

- Chromatic aberration (lateral color fringing): https://en.wikipedia.org/wiki/Chromatic_aberration
