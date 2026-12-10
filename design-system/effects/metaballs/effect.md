# Metaballs

Soft blobs that drift on their own paths and melt into each other where they meet, pulling into bridges and
parting again. A fine pointer joins in as one more blob.

## What it draws

Up to eight balls circle the middle of the canvas on slow Lissajous paths of their own, computed on the CPU once
per frame from the seed and the time (`metaballPaths`), each with a size between 0.75 and 1.25 of `size`. Each
ball adds a kernel `(1 − d²/r²)³` to a field (`pattern.metaball`), and the shape is where the field passes a
threshold, cut with `sdf_aastep`: the edge is one device pixel soft at any size, as sharp in the flat field
between two balls as at a lone ball's rim.

`gooeyness` raises the threshold from 0.15 to 0.6 and widens the kernels to match (`r = size / √(1 − ∛T)`), so a
lone ball keeps its size while two balls reach for each other from further away. The colors are a ramp in OKLab:
ball i takes stop i mod n, and where balls meet the color runs between their stops, weighted by their kernels. A
small lift in lightness toward the thick middles makes the blobs read as soft volumes.

Split: generator only. Techniques: metaball kernel sum, `fwidth` threshold, positions on the CPU, OKLab ramp.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 1–8 token variables | `--color-primary`, `--color-info`, `--color-graphic-2` | — | The ramp; each ball takes a stop in turn, the pointer's ball the last |
| `count` | 1–8 | 6 | — | Balls. Balls past the count weigh nothing, so changing it does not recompile |
| `size` | 0.04–0.3 | 0.1 | `scroll`, `intro` | Radius of a lone ball, as a share of the canvas's short side |
| `gooeyness` | 0–1 | 0.5 | `scroll`, `intro` | How far apart balls start to melt together: 0 firm drops, 1 long bridges |
| `reach` | 0–1 | 0.6 | — | Size of the pointer's ball relative to `size`; 0 leaves the pointer out |
| `speed` | 0–2 | 0.4 | — | How fast the balls drift |

## Budget

Generator, tier T1, one pass at full resolution. Measured on SwiftShader at 1280×720 with eight balls: about 7× the
baseline (T1 allows 16×). A first version that read the color array per ball and broke out of the loop at `count`
measured 13–14×; averaging the ramp position and weighing the unused balls to zero halved it. In `pottery verify` on
this machine's GPU it measured T1. It reads `time` and the pointer, so it runs at 30 fps, 60 while a fine pointer
is over the page. The still is at 1.2 s with a 5 s `firstFrameOffset`.

## Bindings

- The pointer needs no binding: on a fine pointer `Ctx.pointer` is one more ball. On touch and under reduced motion
  there is none.
- `size` ← `intro`: the blobs swell from drops as the canvas first shows (story `GrowOnIntro`).
- `gooeyness` ← `scroll`: they grow gooier as the section passes through (story `ScrollBound`).

## Light theme

It draws the same in both themes: opaque blobs in token colors with coverage as alpha over the page. The default
colors are mid-tone in both themes; on a dark page the blobs stand out more.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the still and the
pointer does not join in. The blobs are saturated and opaque, so text does not go on them: the hero story puts the
blobs in their own panel beside the copy (below it on a phone). It passed verify in light, dark, reduced motion and
at 360 px.

## Use it

- In a panel beside a hero's copy, for a friendly, tactile product.
- As an illustration of merging and splitting (teams, plans, data) in a feature section.
- With `count` 2–3 and large `size`, as a slow, calm background shape.

## When not to use

- Behind text: the blobs are opaque and saturated and move under any line.
- On serious or dense products (finance, admin, health records): the playful motion undercuts the tone.
- More than one canvas of them per page: their motion competes.
- With many colors on a small canvas: the joins turn muddy; two or three colors read best.

## Sources

Metaballs after J. Blinn, "A generalization of algebraic surface drawing" (1982), with the polynomial kernel
`(1 − d²/r²)³` of Wyvill, McPheeters and Wyvill, "Data structure for soft objects" (1986). The threshold cut with
`fwidth` and the positions computed outside the shader were named by watching the metaball backgrounds listed in
`docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` §1.3 and §5 (Paper's metaballs); no code was
taken from them. OKLab after B. Ottosson (2020).

- James Blinn, "A Generalization of Algebraic Surface Drawing", ACM TOG 1982: https://doi.org/10.1145/357306.357310
- Wyvill, McPheeters and Wyvill, "Data structure for soft objects", The Visual Computer 1986: https://doi.org/10.1007/BF01900346
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
- Chris Wellons, "Prospecting for Hash Functions" (2018): the finalizer of the CPU-side integer hash that sets the balls' paths, public domain; its mixing constants are xxHash's 32-bit primes: https://nullprogram.com/blog/2018/07/31/
