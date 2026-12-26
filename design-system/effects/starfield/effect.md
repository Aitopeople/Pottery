# Starfield

Layers of stars drifting at different depths: the nearer the layer, the larger, brighter and faster its stars.
The layers shift with the canvas's pass through the viewport, so the depth reads as parallax, and each star
twinkles on its own. `warp` stretches the stars into streaks; bound to scroll velocity, the sky rushes while the
page scrolls fast and settles when it stops. In a dark theme the stars are light; in a light theme, fine ink.

## What it draws

Each layer is a grid of hashed cells in CSS px (`noise.hash`, integer PCG: one hash per cell, split into two
numbers). A cell holds a star when its third random number is under `density`, anywhere in the cell. A pixel
looks at the 2×2 cells around the cell corner nearest to it and keeps the nearest star, measured in star radii.
The star is a soft point, `r² / (d² + 0.3 r²)`: bright at the center, a faint halo beyond, no square root and no
edge to antialias. A window brings the halo to zero within half a cell. With `warp`, the distance is taken to a
segment from the star back along its motion, so the star becomes a streak, and the field dims as the streaks
spread the light. Each star twinkles on a phase and rate of its own (a parabola per period, not a sine).

| Layer | Cell | Star radius | Moves | Longest streak |
| --- | --- | --- | --- | --- |
| near | 112 px | 1.3 × `size` | 3.5 × | 67 px |
| middle | 64 px | 0.85 × `size` | 2 × | 38 px |
| far | 38 px | 0.55 × `size` | 1 × | 23 px |

`depth` 1 draws the near layer, 2 adds the far one, 3 the middle one. All layers drift along one direction with
time and shift up with the canvas's scroll progress (`Ctx.progress`), each by its factor. A star's own radius is
its layer's divided by 0.7 to 1.6, so a layer has a few large stars and more small ones.

Nothing is cut at a cell border. The four cells around the nearest corner hold every star within half a cell of
the pixel, and no star's light reaches farther: the window ends the halo there, and with `warp` the four cells
are taken half a streak back along the motion while the halo's reach shrinks by half the streak (0.6 of a cell at
most). So a star sits anywhere in its cell at any `size`, and every layer streaks. The plan names a 3×3
neighbourhood; for stars this small it draws the same picture and does not fit T1 (Budget). Within a layer only
the nearest star lights a pixel, which does not show: two halos meet where both are faint. The tint is a ramp of
`colors` in OKLab read once per pixel at the light-weighted mean of the layers' star ids, pushed toward the first
color (id³), so most stars take it.

Split: generator only. Techniques: hashed cells, layered parallax, a windowed Lorentzian point profile, streaks
as distance to a segment, OKLab ramp.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 1–8 token variables | `--color-fg`, `--color-info`, `--color-warning` | — | Star tints; most stars take the first, a few the others |
| `density` | 0.05–1 | 0.45 | `scroll`, `intro` | Share of cells that hold a star |
| `depth` | 1–3 | 3 | — | Layers. Gated at runtime, so changing it does not recompile |
| `size` | 0.5–3 | 1 | — | Star radius, CSS px for the middle layer |
| `twinkle` | 0–1 | 0.5 | — | How much the stars twinkle |
| `parallax` | 0–1 | 0.5 | — | How far the layers shift as the canvas passes through the viewport |
| `warp` | 0–1 | 0 | `scroll-velocity`, `scroll`, `intro` | Streak length, up to 0.6 of a cell in every layer (67, 38 and 23 px) |
| `speed` | 0–2 | 0.3 | — | How fast the layers drift |

`speed` takes no binding on purpose: the drift is time × speed, so a speed that changed with scrolling would jump
the stars. Speed is shown by `warp` instead, which stretches the stars where they are.

## Budget

T1 generator, one pass. Up to three layers each sample the nearest four cells. `speed` and `twinkle` independently drive time. Set both to zero to stop automatic playback. Scroll progress can still move the layers through `parallax` and a velocity binding can still drive `warp`. The still is at 1.5 s, initial offset 2 s.

## Bindings

- `warp` ← `scroll-velocity`: the field rushes into streaks while the page scrolls fast and settles when it stops
  (story `ScrollRush`). Under reduced motion it is off.
- `density` ← `intro`: the stars appear as the canvas first shows (story `FillOnIntro`).
- Parallax needs no binding: the layers follow the canvas's scroll progress. Under reduced motion that is the
  scene's end value, so the stars hold still.

## Light theme

`themes: { light: "ink" }`. Light on a white page would vanish, so in a light theme (`c.dark` 0) the stars are
specks of ink: the same tint a little darker, with the light as coverage (at most 85 %). The default first color is
`--color-fg`, which is near white in a dark theme and near black in a light one.

## Accessibility

Use an opaque text surface in the hero. Individual stars travel behind the heading, so a passing still cannot establish contrast for the animation. Reduced motion fixes the scroll position and clock.

## Use it

- Behind a dark hero for a data, infrastructure or space-themed product.
- With `warp` bound to scroll velocity, on a long page where scrolling should feel like travel.
- Under `aurora` or `light-trails` as a quiet bottom layer.

## When not to use

- On a section that is dark in a light theme (an inverse panel): the stars turn to ink there and disappear.
- With `warp` always high on a page people read: constant streaks are tiring and suggest motion that is not
  happening.
- At high `density` and `size` behind small text: the specks start to compete with punctuation.
- On app screens: it is decoration.

## Sources

A layered star field with hashed cells and parallax is a long-standing demo technique; the structure (hashed cells,
layers at different scales and speeds, a warp boost) was named by watching the starfield backgrounds listed in
`docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` §2 (React Bits' Galaxy, Hyperspeed); no code
was taken from them. The integer hash is PCG after Jarzynski and Olano, JCGT 9(3) 2020 (`noise.hash`). OKLab after
B. Ottosson (2020).

- Mark Jarzynski and Marc Olano, "Hash Functions for GPU Rendering", JCGT 9(3), 2020: https://www.jcgt.org/published/0009/03/02/
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/
