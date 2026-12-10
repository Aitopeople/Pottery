# Text mask

Page text as a shape. The heading stays real text in the DOM, read, selected and translated as usual; the canvas
draws a copy of its letters as a distance field that other layers use as a `mask` or a material's outline (a
gradient inside a headline, neon or metal letters).

## What it draws

The element marked `data-effect-anchor="<this layer's id>"` (the nearest one to the canvas) is drawn once with
Canvas2D, word by word where the page lays it out, in its own computed font, after `document.fonts.ready`. No
font is fetched. The coverage becomes a texture (preprocess, `runtime/preprocess.ts`):

- R: the signed distance to the outline, ±`pad` px (the exact Euclidean distance transform, inside and out),
- G: an edge gradient, 0 on the outline rising to 1 at the thickest part of a letter (a Poisson solve), which
  `liquid-metal` reads through `p_shape_edge`,
- B: the coverage.

The field covers the text's box grown by `pad`, at up to two texels per CSS px and 1024 texels on its longest
side. It is made once per text, font and size, cached page-wide (eight entries), and made again when fonts finish
loading or the layout resizes the text. Until it is ready the shape is empty, and a still waits for it.

While the canvas draws from it, the element carries `data-effect-live`, so the page hides its own copy only then:
`data-effect-live:text-transparent`. Without WebGL, on a lost context or under a poster, the attribute is
absent and the text shows as usual.

Split: one shape with a preprocess step. Techniques: distance transform (Felzenszwalb and Huttenlocher), Poisson
edge gradient.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `pad` | 4–160 | 48 | — | CSS px around the text that the field covers; keep it at least twice a neon `glow`. Changing it remakes the field |
| `grow` | −32–64 | 0 | `scroll`, `intro`, `pointer` | Moves the outline out (positive) or in, in CSS px |
| `with` | a shape layer's id | — | — | Another shape to combine with (recompiles) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | How the two combine |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | Width of the rounded join in CSS px |

## Budget

Shape, tier T1: one texture read per pixel, folded into the shader of the layer that reads it (no pass of its
own). The field costs CPU once per text: about 120 ms for a display heading (a 1024 × 300 field, measured in Node),
spread over slices of about 8 ms so input and frames keep going, off the frame loop. It reads nothing that moves; a `grow` binding makes it animate.

## Accessibility

The text stays in the DOM with its element and role: screen readers, selection, find in page, translation and
zoom all work on it. Only its letters are hidden (`text-transparent`: the selection highlight and the focus ring
still show, which `opacity-0` would hide; `invisible` or `display: none` would also stop the canvas drawing it),
and only while the canvas draws it. The canvas copy follows the page's layout, so it wraps and resizes with the
text.

The drawn letters need the contrast of any text: 4.5:1 against what is around them, 3:1 for large text.
`pottery verify` measures it from the still's pixels (`text-in-effect`): each pixel inside a letter against the
background next to it. Fill the letters with colors made for text (`--color-fg`, `--color-primary-fg` and the
other `*-fg` tokens); a field that passes through a light color in the light theme fails for that part of the
word.

## Use it

- A display heading filled with a gradient or a moving field (`mask`), with `neon` or `liquid-metal` on it.
- Short text: a heading, a word, a number.

## When not to use

- Body text or anything longer than a line or two: the field is one texture per element, and filled text is
  harder to read.
- A static gradient in text: CSS `background-clip: text` does it without a canvas.
- Text that changes often (a counter, a live value): each new text makes a new field on the CPU.
- Text in a font the page has not loaded: the copy is drawn in the fallback font until the font arrives.

## Sources

Distance transform: P. Felzenszwalb and D. Huttenlocher, "Distance Transforms of Sampled Functions" (Theory of
Computing, 2012). The edge gradient solves ∇²u = −1 inside the shape, coarse to fine with Jacobi sweeps, as in
Paper Shaders' liquid-metal preprocessing (Apache-2.0), whose idea, not code, it follows. Written for Pottery.

- Pedro Felzenszwalb and Daniel Huttenlocher, "Distance Transforms of Sampled Functions", Theory of Computing 8, 2012: https://doi.org/10.4086/toc.2012.v008a019
- Paper Shaders, `liquid-metal` (Apache-2.0; its idea was followed, its code was not copied): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/liquid-metal.ts
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
