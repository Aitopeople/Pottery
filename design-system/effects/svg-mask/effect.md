# SVG mask

A same-origin SVG logo as a shape. The logo stays in the DOM with its name; the canvas draws a distance field of
it once, with an edge gradient that `liquid-metal` and `neon` read, so a brand mark can glow or turn to chrome.

## What it draws

The element marked `data-effect-anchor="<this layer's id>"` must be an inline `<svg>` or a loaded `<img>` from
the page's own origin (or a `data:`/`blob:` URL). An inline SVG is serialised to a blob URL (its `currentColor`
becomes black, so fills count) and drawn into a 512-texel field (on its longest side) fitted to the element's box
grown by `pad`. Nothing is fetched; an image from another origin is refused with a console error, and the shape
stays empty. The coverage becomes the same texture as `text-mask`'s (preprocess):

- R: the signed distance to the outline, ±`pad` px,
- G: an edge gradient, 0 on the outline rising smoothly to 1 at the logo's deepest point (a Poisson solve, coarse
  to fine, 40 sweeps per level),
- B: the coverage.

It is made once per markup (or image address), size and `pad`, cached page-wide. While the canvas draws from it,
the element carries `data-effect-live`, so the page can hide its own copy only then: `data-effect-live:text-transparent`
for a mark that fills with `currentColor`.

Split: one shape with a preprocess step. Techniques: distance transform, Poisson edge gradient.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `pad` | 4–160 | 32 | — | CSS px around the logo that the field covers; keep it at least twice a neon `glow` |
| `grow` | −32–64 | 0 | `scroll`, `intro`, `pointer` | Moves the outline out (positive) or in, in CSS px |
| `with` | a shape layer's id | — | — | Another shape to combine with (recompiles) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | How the two combine |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | Width of the rounded join in CSS px |

## Budget

Shape, tier T1: one texture read per pixel, folded into the shader of the layer that reads it. The field costs
CPU once per logo (a 512² field: about 115 ms, measured in Node), in slices of about 8 ms, off the frame loop. The field's resolution does not follow the
logo's size: above about 256 CSS px, fine details soften; keep `liquid-metal`'s `mask` on the same shape for a
crisp edge.

## Accessibility

The logo stays in the DOM: give an inline `<svg>` `role="img"` and an `aria-label` (or an `<img>` its `alt`), as
without the effect. `text-transparent` takes the paint of a `fill-current` mark away while the canvas draws it and
keeps the element, its name and its focus ring; `invisible` or `display: none` would remove it and stop the
canvas drawing it. A mark that says something (a logo, an icon) needs 3:1 against what is around it;
`pottery verify` measures the drawn mark from the still's pixels (`text-in-effect`) and asks for a look where part
of it is below.

## Use it

- A brand mark in `liquid-metal` or `neon` on a hero or a launch page.
- A logo-shaped window onto a field (`mask`) or a knockout (`maskMode="invert"`).

## When not to use

- An image from a CDN or another origin: it is not read (no fetch, no tainted canvas). Inline the SVG or serve it
  from your origin.
- A detailed illustration or a photo: the field keeps outlines, not fine detail or color.
- A small logo in a header or footer: a 512² field and a WebGL context for a 32 px mark are waste.
- A logo whose markup changes on interaction (hover states inside the SVG): each change makes a new field.

## Sources

The same field as `text-mask` (Felzenszwalb and Huttenlocher's distance transform; a Poisson edge gradient
following the idea of Paper Shaders' liquid-metal preprocessing, Apache-2.0, without its code). Written for
Pottery.

- Pedro Felzenszwalb and Daniel Huttenlocher, "Distance Transforms of Sampled Functions", Theory of Computing 8, 2012: https://doi.org/10.4086/toc.2012.v008a019
- Paper Shaders, `liquid-metal` (Apache-2.0; its idea was followed, its code was not copied): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/liquid-metal.ts
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
