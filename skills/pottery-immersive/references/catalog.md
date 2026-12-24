# Effect and recipe catalog

<!-- Generated from each effect's `defineEffect` and `registry-item.json` (`design-system/effects/*/`) and each recipe's `registry-item.json` (`design-system/recipes/*/`) by `node design-system/scripts/effects-catalog.mjs`. Do not edit; change the effect or the recipe. -->

The 39 effects and 21 recipes of Pottery's default design system, as of the CLI these skills came with. A project's registry may differ: `pottery find --kind effect` and `pottery find --kind recipe` list what it has, and each effect's `effect.md` says when not to use it.

How to read it:

- **Kind** says what a layer reads, and so what it costs. `generator`, `shape`, `pointwise` and `warp` fold into one shader. A `gather` renders the layers below to a texture first (one more pass); a `history` keeps the previous frame (two more).
- **Tier**: T0 does not move, T1 is one pass at full resolution, T2 is a half-resolution field, T3 is an explicit opt-in. Cost adds T1 = 1, T2 = 3, T3 = 5 per layer (T0 = 0).
- A mark such as "T1 with `levels={1}`" beside a tier means the layer counts as that lower tier in the budget in that configuration (its cost, and the one-T2-layer-per-viewport rule). It still renders as its own tier.
- **Light theme**: `ink` draws ink on paper in a light theme instead of light on dark; `own` has another treatment of its own; `—` is one picture in both themes. An effect that fills with token colors follows the theme through its tokens, but one that draws light (a glow, a beam, neon) belongs on a surface that is dark in both themes.
- **Passes** is the effect alone in a canvas. For a stack, `data-passes` and the filmstrip say the count.
- A prop reads `name` range (default). **Binds** lists the bindings the prop takes in place of a value (`time`, `pointer`, `scroll`, `intro`, `scroll-velocity`); without it, the prop takes values only.
- A **compile-time** prop is part of the shader's source: changing it recompiles, so do not bind it or change it every frame.
- Color props take token variables (`--color-primary`) only.
- The layer component is the PascalCase name: `mesh-gradient` is `<MeshGradient>` from `@/components/ui/effects/mesh-gradient`; a recipe is `@/components/ui/recipes/<name>`.
- A recipe's **surface** is `marketing` (landing, product and campaign pages) or `app`. **Weight** `heavy` means a canvas, a loop or a pinned scene. **Loops** means it moves on its own for more than 5 seconds, and `motion` under **Needs** is the Motion library.

## Effects

| Effect | Kind | Tier | Passes | Light theme | Mood | What it draws |
| --- | --- | --- | ---: | --- | --- | --- |
| `aurora` | generator | T1 | 1 | `ink` | dreamy, night, calm, atmospheric | Curtains of light that sway across the top of a section |
| `aurora-volume` | generator | T2 | 2 | `ink` | dramatic, night, dreamy, atmospheric | Folded curtains of light that stand in depth across a night sky |
| `dot-field` | generator | T1 | 1 | — | technical, minimal, playful, precise | A grid of dots that parts around the pointer |
| `flow-field` | generator | T2; T1 with `levels={1}` | 2 | — | fluid, organic, dramatic, premium | Ink-like folds of color that flow and curl |
| `grain-gradient` | generator | T1 | 1 | — | editorial, analog, bold, texture | Banded color shapes with grainy, printed edges |
| `light-trails` | generator | T1 | 1 | `ink` | light, technical, flow, speed | Points of light sweep along curved paths with soft, tapering tails |
| `line-waves` | generator | T1 | 1 | `ink` | calm, technical, elegant, night | Thin lines of light waving across a section |
| `liquid-metal` | generator | T2 | 2 | — | premium, futuristic, bold, metal | Chrome bands flowing over a shape, bending around its outline |
| `mesh-gradient` | generator | T1 | 1 | — | calm, premium, soft, airy | Soft color fields drifting into each other |
| `metaballs` | generator | T1 | 1 | — | playful, fluid, friendly, soft | Soft blobs that drift and melt into each other |
| `neon` | generator | T1 | 1 | — | night, retro, bold, glow | A neon tube along a shape's outline: white-hot core, colored halo, optional flicker |
| `overprint` | generator | T1 | 1 | `own` | print, graphic, editorial, playful | A sun and two ridges printed from two ink plates, with a third color where they overlap |
| `paper-texture` | generator | T0 | 1 | — | warm, crafted, editorial, calm | A still sheet of paper with grain, fibers and folds |
| `plasma-volume` | generator | T2 | 2 | `ink` | dramatic, futuristic, energetic, night | Glowing sheets of plasma twisting through depth |
| `silk` | generator | T1 | 1 | `own` | luxurious, calm, premium, fluid | A sheet of satin folding slowly under a studio light |
| `starfield` | generator | T1 | 1 | `ink` | night, dreamy, calm, futuristic | Layers of stars drifting at different depths |
| `shape-capsule` | shape | T1 | 1 | — | geometric, mask | A thick segment with round ends as a signed distance: pills, strokes, a bar that grows |
| `shape-circle` | shape | T1 | 1 | — | geometric, mask | A circle as a signed distance: a mask, a material's outline, or a disc |
| `shape-ring` | shape | T1 | 1 | — | geometric, mask, progress | A ring or an arc with round caps as a signed distance: progress rings, orbits, outlines |
| `shape-rounded-box` | shape | T1 | 1 | — | geometric, mask | A rectangle with rounded corners as a signed distance: card and window masks, frames |
| `svg-mask` | shape | T1 | 1 | — | brand, mask, logo | A same-origin SVG logo as a shape, with an edge gradient for metal and neon |
| `text-mask` | shape | T1 | 1 | — | editorial, mask, typographic | Page text as a shape: a mask or a material's outline, with the text kept in the DOM |
| `cursor-light` | pointwise | T1 | 1 | — | premium, interactive, calm, glow | A soft light that follows the pointer over the layers below |
| `dither` | pointwise | T1 | 1 | — | retro, pixel, graphic, bold | Ordered Bayer dithering of the layers below to a palette of token colors |
| `gradient-map` | pointwise | T0 | 1 | — | bold, editorial, brand, graphic | Recolors the layers below by lightness along a ramp of token colors; two stops make a duotone |
| `grain` | pointwise | T1 | 1 | — | analog, editorial, warm, texture | Film grain over the layers below, or over the page when nothing is below |
| `halftone` | pointwise | T1 | 1 | — | print, retro, editorial, graphic, comic | A printed dot screen over the layers below: ink on paper, the colors below, or CMYK |
| `reveal` | pointwise | T1 | 1 | — | cinematic, bold, editorial | A circle, rounded box, wipe or noise dissolve that opens over the layers below as a binding moves |
| `tone` | pointwise | T0 | 1 | — | cinematic, muted, vivid, finish | Exposure, contrast and saturation of the layers below, with an optional tone map |
| `vignette` | pointwise | T0 | 1 | — | cinematic, focus, calm, editorial | Darkens, fades or tints the layers below toward the corners |
| `pointer-stir` | warp | T1 | 1 | — | playful, fluid, interactive | The pointer drags the layers below like a finger through paint |
| `ripple` | warp | T1 | 1 | — | water, playful, calm, interactive | Concentric waves pushing the layers below out from a point, the pointer or a scroll-driven front |
| `swirl` | warp | T1 | 1 | — | psychedelic, playful, bold, motion | Twists the layers below around a center, or wraps them into polar coordinates |
| `bloom` | gather | T2 | 2 | — | glow, dreamy, cinematic, neon | A soft glow spilling from the bright parts of the layers below |
| `chromatic` | gather | T1 | 2 | — | glitch, cinematic, retro, motion | Split red and blue toward the edges of a lens or along a chosen direction |
| `fluted-glass` | gather | T2 | 2 | — | premium, architectural, calm, glass | Reeded glass over the layers below: refraction per flute, dispersion, highlights |
| `pixelate` | gather | T1 | 2 | — | retro, pixel, playful, glitch | Big square or round pixels of the layers below |
| `progressive-blur` | gather | T2 | 2 | — | soft, depth, focus, glass | Soften one edge of the layers below and keep the rest in focus |
| `trail` | history | T2 | 3 | — | playful, interactive, bold | The pointer paints a fading stroke over the layers below |

## Props

### Generators

#### `aurora`

`<Aurora>` · generator · T1 · passes 1. Curtains of light that sway across the top of a section.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 2–8 color tokens (`--color-glow-3`, `--color-info`, `--color-glow-1`)
- `amplitude`: 0–1 (0.5). binds: `pointer`, `scroll`, `intro`
- `softness`: 0–1 (0.35)
- `height`: 0.1–1 (0.6). binds: `scroll`, `intro`
- `reach`: 0–1 (0.5)
- `rays`: 0–1 (0.5). Variation in the height of the rays
- `speed`: 0–2 (0.5)

- In a light theme it draws ink on paper instead of light on dark, so it works on a page in either theme.

#### `aurora-volume`

`<AuroraVolume>` · generator · T2 · passes 2. Folded curtains of light that stand in depth across a night sky.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 1–3 color tokens (`--color-glow-3`, `--color-info`, `--color-glow-1`)
- `height`: 0.1–1 (0.6). binds: `scroll`, `intro`
- `folds`: 0–1 (0.7). binds: `pointer`, `scroll`
- `rays`: 0–1 (0.6). Contrast of the fine vertical rays
- `brightness`: 0–2 (1). binds: `scroll`, `intro`
- `haze`: 0–1 (0.2)
- `speed`: 0–2 (0.5)

- In a light theme it draws ink on paper instead of light on dark, so it works on a page in either theme.

#### `dot-field`

`<DotField>` · generator · T1 · passes 1. A grid of dots that parts around the pointer.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 1–8 color tokens (`--color-line-strong`, `--color-primary`)
- `spacing`: 8–64 (24)
- `size`: 0.04–0.4 (0.12). binds: `scroll`, `intro`
- `falloff`: 0.05–1 (0.3)
- `push`: 0–1 (0.6). binds: `scroll`, `intro`
- `wave`: 0–1 (0.35). binds: `scroll`, `intro`
- `speed`: 0–2 (0.5)

#### `flow-field`

`<FlowField>` · generator · T2; T1 with `levels={1}` · passes 2. Ink-like folds of color that flow and curl.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 2–8 color tokens (`--color-decor-1-soft`, `--color-surface`, `--color-decor-1`, `--color-decor-2`)
- `scale`: 0.5–4 (1.6)
- `warp`: 0–3 (1.4). binds: `scroll`, `intro`, `pointer`
- `levels`: 1–2, whole (2). compile-time
- `speed`: 0–2 (0.4)

- With `levels={1}` it counts as T1 in the budget (its cost and the one-T2-layer-per-viewport rule); it still renders as T2.

#### `grain-gradient`

`<GrainGradient>` · generator · T1 · passes 1. Banded color shapes with grainy, printed edges.

Set all of `speed` to 0 to stop this layer's clock.

- `shape`: `"wave"` | `"ripple"` | `"blob"` | `"sphere"` (`"wave"`). compile-time
- `colors`: 2–8 color tokens (`--color-surface`, `--color-decor-1-soft`, `--color-decor-2`, `--color-primary`)
- `steps`: 2–16, whole (7)
- `softness`: 0–1 (0.3)
- `grain`: 0–1 (0.5). binds: `scroll`, `intro`
- `speed`: 0–2 (0.5)

#### `light-trails`

`<LightTrails>` · generator · T1 · passes 1. Points of light sweep along curved paths with soft, tapering tails.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 1–6 color tokens (`--color-glow-1`, `--color-info`, `--color-glow-3`)
- `count`: 3–24, whole (14)
- `width`: 0.5–4 (1.2)
- `bend`: 0–1 (0.65). binds: `pointer`, `scroll`, `intro`
- `tail`: 0.05–0.65 (0.3)
- `speed`: 0–2 (0.45)
- `progress`: 0–1 (0). binds: `scroll`, `intro`

- In a light theme it draws ink on paper instead of light on dark, so it works on a page in either theme.

#### `line-waves`

`<LineWaves>` · generator · T1 · passes 1. Thin lines of light waving across a section.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 1–8 color tokens (`--color-glow-3`, `--color-glow-2`, `--color-glow-1`)
- `count`: 1–12, whole (7)
- `amplitude`: 0–1 (0.5). binds: `pointer`, `scroll`, `intro`
- `spread`: 0–1 (0.35). binds: `scroll`, `intro`
- `glow`: 0–2 (0.6). binds: `scroll`, `intro`
- `width`: 0.5–4 (1.2)
- `pull`: 0–1 (0.5)
- `speed`: 0–2 (0.4)

- In a light theme it draws ink on paper instead of light on dark, so it works on a page in either theme.

#### `liquid-metal`

`<LiquidMetal>` · generator · T2 · passes 2. Chrome bands flowing over a shape, bending around its outline.

Set all of `speed` to 0 to stop this layer's clock.

- `shape`: the `id` of a shape layer in the same canvas. The shape the metal fills
- `stops`: 2–8 stops of `{ color, at }` (`--color-fg` at 0, `--color-fg` at 0.5, `--color-fg-subtle` at 0.72, `--color-fg-subtle` at 0.86, `--color-fg` at 1). One period of the bands; make the first and last the same color so they repeat seamlessly
- `repetition`: 0.5–12 (3). Band periods across the canvas's height
- `bend`: 0–4 (1.6). How far the bands follow the outline inward
- `distortion`: 0–1.5 (0.35). binds: `scroll`, `intro`, `pointer`; How much noise ripples the bands
- `shift`: 0–0.3 (0.05). Red/blue phase shift: color fringes at band edges
- `angle`: -180–180 (70)
- `speed`: 0–2 (0.25). Band periods the flow moves per second; not bindable, since it multiplies the clock
- `bevel`: 2–200 (24). CSS px of the edge gradient made from distance, for shapes without one

- Reads a shape layer: give `shape` that layer's `id`. Without one there is no outline to draw on.
- Installs with: `shape-circle`, `svg-mask`, `text-mask`.

#### `mesh-gradient`

`<MeshGradient>` · generator · T1 · passes 1. Soft color fields drifting into each other.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 2–8 color tokens (`--color-decor-1-soft`, `--color-surface`, `--color-decor-1`, `--color-decor-2`)
- `count`: 2–8, whole (4)
- `swirl`: -1–1 (0.1). binds: `pointer`, `scroll`
- `distortion`: 0–1 (0.8). binds: `scroll`, `intro`
- `speed`: 0–2 (0.6)

#### `metaballs`

`<Metaballs>` · generator · T1 · passes 1. Soft blobs that drift and melt into each other.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 1–8 color tokens (`--color-primary`, `--color-info`, `--color-glow-2`)
- `count`: 1–8, whole (8)
- `size`: 0.04–0.3 (0.12). binds: `scroll`, `intro`
- `gooeyness`: 0–1 (0.7). binds: `scroll`, `intro`
- `reach`: 0–1 (0.6)
- `speed`: 0–2 (0.4)

#### `neon`

`<Neon>` · generator · T1 · passes 1. A neon tube along a shape's outline: white-hot core, colored halo, optional flicker.

Set all of `flicker` to 0 to stop this layer's clock.

- `shape`: the `id` of a shape layer in the same canvas. The shape layer the tube follows
- `color`: one color token (`--color-primary`)
- `width`: 0–48 (3). Tube width in CSS px; 0 lights the whole shape
- `glow`: 2–80 (22). binds: `scroll`, `intro`, `pointer`; Halo radius in CSS px; it reaches nothing at twice this
- `intensity`: 0–3 (1). binds: `scroll`, `intro`, `pointer`
- `flicker`: 0–1 (0.15). Depth of the smooth, gentle dip

- Reads a shape layer: give `shape` that layer's `id`. Without one there is no outline to draw on.
- Installs with: `shape-rounded-box`, `text-mask`.

#### `overprint`

`<Overprint>` · generator · T1 · passes 1. A sun and two ridges printed from two ink plates, with a third color where they overlap.

- `colors`: 2–2 color tokens (`--color-graphic-5`, `--color-graphic-1`)
- `second`: 0–1 (1). binds: `scroll`, `intro`
- `slip`: 0–40 (5). binds: `scroll`, `intro`
- `size`: 4–40 (9)

- In a light theme it draws another picture of its own, so it works on a page in either theme.

#### `paper-texture`

`<PaperTexture>` · generator · T0 · passes 1. A still sheet of paper with grain, fibers and folds.

- `color`: one color token (`--color-surface-subtle`)
- `grain`: 0–1 (0.5)
- `fibers`: 0–1 (0.5)
- `folds`: 0–4, whole (2)
- `crease`: 0–1 (0.5)
- `scale`: 0.5–2 (1)

#### `plasma-volume`

`<PlasmaVolume>` · generator · T2 · passes 2. Glowing sheets of plasma twisting through depth.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 1–3 color tokens (`--color-glow-1`, `--color-info`, `--color-glow-3`)
- `density`: 0–1 (0.5). binds: `scroll`, `intro`
- `twist`: -1–1 (0.4). binds: `pointer`, `scroll`
- `center`: [x, y] -0.5–1.5 ([0.5, 0.7])
- `speed`: 0–2 (0.5)

- In a light theme it draws ink on paper instead of light on dark, so it works on a page in either theme.

#### `silk`

`<Silk>` · generator · T1 · passes 1. A sheet of satin folding slowly under a studio light.

Set all of `speed` to 0 to stop this layer's clock.

- `colors`: 1–8 color tokens (`--color-primary`, `--color-info`)
- `detail`: 1–8, whole (5)
- `scale`: 0.5–2.5 (1)
- `sheen`: 0–1 (0.6). binds: `pointer`, `scroll`, `intro`
- `light`: -1–1 (-0.5). binds: `pointer`, `scroll`
- `speed`: 0–1.5 (0.3)

- In a light theme it draws another picture of its own, so it works on a page in either theme.

#### `starfield`

`<Starfield>` · generator · T1 · passes 1. Layers of stars drifting at different depths.

Set all of `speed`, `twinkle` to 0 to stop this layer's clock.

- `colors`: 1–8 color tokens (`--color-fg`, `--color-info`, `--color-warning`)
- `density`: 0.05–1 (0.45). binds: `scroll`, `intro`
- `depth`: 1–3, whole (3)
- `size`: 0.5–3 (1)
- `twinkle`: 0–1 (0.5)
- `parallax`: 0–1 (0.5)
- `warp`: 0–1 (0). binds: `scroll-velocity`, `scroll`, `intro`
- `speed`: 0–2 (0.3)

- In a light theme it draws ink on paper instead of light on dark, so it works on a page in either theme.

### Shapes and masks

#### `shape-capsule`

`<ShapeCapsule>` · shape · T1 · passes 1. A thick segment with round ends as a signed distance: pills, strokes, a bar that grows.

- `from`: [x, y] ([0.3, 0.5]). binds: `pointer`, `scroll`, `intro`
- `to`: [x, y] ([0.7, 0.5]). binds: `pointer`, `scroll`, `intro`
- `radius`: 0–2048 (0.08). binds: `scroll`, `intro`
- `units`: `"uv"` | `"px"` | `"anchor"` (`"uv"`). uv: positions 0–1 over the canvas (y up), sizes as fractions of its shorter side. px: CSS px from the canvas's bottom-left. anchor: the same as uv over the box of the element marked data-effect-anchor="<id>"
- `with`: the `id` of a shape layer in the same canvas. Another shape layer's id to combine with
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). binds: `scroll`, `intro`; Blend width of the combination in CSS px (smin); 0 is a hard edge

#### `shape-circle`

`<ShapeCircle>` · shape · T1 · passes 1. A circle as a signed distance: a mask, a material's outline, or a disc.

- `center`: [x, y] ([0.5, 0.5]). binds: `pointer`, `scroll`, `intro`
- `radius`: 0–4096 (0.25). binds: `pointer`, `scroll`, `intro`
- `units`: `"uv"` | `"px"` | `"anchor"` (`"uv"`). uv: positions 0–1 over the canvas (y up), sizes as fractions of its shorter side. px: CSS px from the canvas's bottom-left. anchor: the same as uv over the box of the element marked data-effect-anchor="<id>"
- `with`: the `id` of a shape layer in the same canvas. Another shape layer's id to combine with
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). binds: `scroll`, `intro`; Blend width of the combination in CSS px (smin); 0 is a hard edge

#### `shape-ring`

`<ShapeRing>` · shape · T1 · passes 1. A ring or an arc with round caps as a signed distance: progress rings, orbits, outlines.

- `center`: [x, y] ([0.5, 0.5]). binds: `pointer`, `scroll`, `intro`
- `radius`: 0–4096 (0.3). binds: `pointer`, `scroll`, `intro`
- `thickness`: 0–1024 (0.04). binds: `scroll`, `intro`
- `arc`: 0–360 (360). binds: `scroll`, `intro`, `pointer`; Degrees of the ring drawn; 360 is the whole ring
- `angle`: -360–360 (90). binds: `scroll`, `time`; Where the arc's middle points, in degrees (90: up)
- `units`: `"uv"` | `"px"` | `"anchor"` (`"uv"`). uv: positions 0–1 over the canvas (y up), sizes as fractions of its shorter side. px: CSS px from the canvas's bottom-left. anchor: the same as uv over the box of the element marked data-effect-anchor="<id>"
- `with`: the `id` of a shape layer in the same canvas. Another shape layer's id to combine with
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). binds: `scroll`, `intro`; Blend width of the combination in CSS px (smin); 0 is a hard edge

#### `shape-rounded-box`

`<ShapeRoundedBox>` · shape · T1 · passes 1. A rectangle with rounded corners as a signed distance: card and window masks, frames.

- `center`: [x, y] ([0.5, 0.5]). binds: `pointer`, `scroll`, `intro`
- `size`: [x, y] ([0.6, 0.5]). binds: `scroll`, `intro`; Width and height; in uv and anchor units, fractions of the frame's width and height
- `radius`: 0–2048 (0.06). binds: `scroll`, `intro`; Corner radius, at most half the shorter side
- `units`: `"uv"` | `"px"` | `"anchor"` (`"uv"`). uv: positions 0–1 over the canvas (y up), sizes as fractions of its shorter side. px: CSS px from the canvas's bottom-left. anchor: the same as uv over the box of the element marked data-effect-anchor="<id>"
- `with`: the `id` of a shape layer in the same canvas. Another shape layer's id to combine with
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). binds: `scroll`, `intro`; Blend width of the combination in CSS px (smin); 0 is a hard edge

#### `svg-mask`

`<SvgMask>` · shape · T1 · passes 1. A same-origin SVG logo as a shape, with an edge gradient for metal and neon.

- `pad`: 4–160 (32). CSS px around the logo that the distance field covers: keep it at least twice a neon glow
- `grow`: -32–64 (0). binds: `scroll`, `intro`, `pointer`; Moves the outline out (positive) or in, in CSS px
- `with`: the `id` of a shape layer in the same canvas. Another shape layer's id to combine with
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). binds: `scroll`, `intro`

- Builds a field texture on the CPU once and caches it (not per frame); a changed source builds it again.

#### `text-mask`

`<TextMask>` · shape · T1 · passes 1. Page text as a shape: a mask or a material's outline, with the text kept in the DOM.

- `pad`: 4–160 (48). CSS px around the text that the distance field covers: keep it at least twice a neon glow
- `grow`: -32–64 (0). binds: `scroll`, `intro`, `pointer`; Moves the outline out (positive) or in, in CSS px
- `with`: the `id` of a shape layer in the same canvas. Another shape layer's id to combine with
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). binds: `scroll`, `intro`

- Builds a field texture on the CPU once and caches it (not per frame); a changed source builds it again.

### Pointwise layers: color, finish, light

#### `cursor-light`

`<CursorLight>` · pointwise · T1 · passes 1. A soft light that follows the pointer over the layers below.

- `color`: one color token (`--color-decor-glow`). The light's color; the glow token or another strong one, since a subtle one turns dark in the dark theme
- `radius`: 20–1200 (260). binds: `scroll`, `intro`; Where the light ends, in CSS px
- `strength`: 0–2 (0.9). binds: `pointer`, `scroll`, `intro`
- `follow`: `true` | `false` (`true`). Sit on the pointer; false holds the light at position
- `position`: [x, y] ([0.5, 0.6]). binds: `pointer`, `scroll`, `intro`; Where the light rests, in uv (y up)
- `idle`: 0–1 (0). Strength at rest with no pointer, as a fraction

#### `dither`

`<Dither>` · pointwise · T1 · passes 1. Ordered Bayer dithering of the layers below to a palette of token colors.

- `colors`: 2–8 color tokens (`--color-surface-inverse`, `--color-primary`, `--color-primary-subtle`)
- `matrix`: `"2"` | `"4"` | `"8"` (`"4"`)
- `pixel`: 1–8 (2)
- `contrast`: 0.5–2 (1)

#### `gradient-map`

`<GradientMap>` · pointwise · T0 · passes 1. Recolors the layers below by lightness along a ramp of token colors; two stops make a duotone.

- `stops`: 2–8 stops of `{ color, at }` (`--color-surface-inverse` at 0, `--color-primary` at 0.55, `--color-primary-subtle` at 1)
- `low`: 0–1 (0)
- `high`: 0–1 (1)
- `stepped`: `true` | `false` (`false`)
- `invert`: `true` | `false` (`false`). A negative: shadows take the lighter end of the ramp

#### `grain`

`<Grain>` · pointwise · T1 · passes 1. Film grain over the layers below, or over the page when nothing is below.

Set all of `amount` to 0 to stop this layer's clock.

- `amount`: 0–0.3 (0.06). binds: `scroll`, `intro`

#### `halftone`

`<Halftone>` · pointwise · T1 · passes 1. A printed dot screen over the layers below: ink on paper, the colors below, or CMYK.

- `mode`: `"ink"` | `"color"` | `"cmyk"` (`"ink"`). compile-time
- `size`: 4–40 (8). binds: `scroll`, `intro`
- `angle`: 0–90 (45)
- `ink`: one color token (`--color-fg`)
- `paper`: one color token (`--color-surface`)

#### `reveal`

`<Reveal>` · pointwise · T1 · passes 1. A circle, rounded box, wipe or noise dissolve that opens over the layers below as a binding moves.

- `shape`: `"circle"` | `"rounded-box"` | `"wipe"` | `"dissolve"` (`"rounded-box"`). compile-time; The mask's shape
- `open`: 0–1 (1). binds: `intro`, `scroll`; 0 closed (or the starting box), 1 the whole canvas
- `center`: [x, y] 0–1 ([0.5, 0.5]). Where the circle and the box start, in uv (y up)
- `start`: [x, y] 0–1 ([0.6, 0.5]). rounded-box: its width and height at open 0, as shares of the canvas
- `radius`: 0–160 (24). rounded-box: the corner radius at open 0 in CSS px; it reaches 0 at open 1
- `angle`: 0–360 (90). wipe: the direction it travels, in degrees (90 = upward)
- `scale`: 16–480 (96). dissolve: the size of the noise's features in CSS px
- `softness`: 0–64 (1). The edge's width in CSS px; 1 is a crisp antialiased edge

#### `tone`

`<Tone>` · pointwise · T0 · passes 1. Exposure, contrast and saturation of the layers below, with an optional tone map.

- `exposure`: -3–3 (0)
- `contrast`: 0–2 (1)
- `saturation`: 0–2 (1)
- `tonemap`: `"none"` | `"reinhard"` | `"tanh"` | `"aces"` (`"none"`). compile-time

#### `vignette`

`<Vignette>` · pointwise · T0 · passes 1. Darkens, fades or tints the layers below toward the corners.

- `mode`: `"darken"` | `"fade"` | `"tint"` (`"darken"`). compile-time
- `radius`: 0–1.5 (0.75)
- `softness`: 0.05–1.5 (0.6)
- `strength`: 0–1 (0.6)
- `center`: [x, y] 0–1 ([0.5, 0.5])
- `color`: one color token (`--color-surface`)

### Warps

#### `pointer-stir`

`<PointerStir>` · warp · T1 · passes 1. The pointer drags the layers below like a finger through paint.

- `radius`: 8–400 (90). Reach of the stir around the path, in CSS px
- `strength`: 0–2 (0.6). binds: `scroll`, `intro`
- `swirl`: -1–1 (0.35). Turn around the path; the sign picks the direction
- `life`: 100–4000 (900). ms before a point of the path stops stirring

#### `ripple`

`<Ripple>` · warp · T1 · passes 1. Concentric waves pushing the layers below out from a point, the pointer or a scroll-driven front.

Set all of `speed` to 0 to stop this layer's clock.

- `center`: [x, y] 0–1 ([0.5, 0.5])
- `follow`: `true` | `false` (`false`)
- `amplitude`: 0–0.05 (0.012). binds: `scroll`, `intro`, `scroll-velocity`
- `frequency`: 2–60 (14)
- `speed`: -2–2 (0.4)
- `decay`: 0–8 (1.5)
- `reach`: 0–2 (2). binds: `scroll`, `intro`

#### `swirl`

`<Swirl>` · warp · T1 · passes 1. Twists the layers below around a center, or wraps them into polar coordinates.

- `mode`: `"swirl"` | `"polar"` (`"swirl"`). compile-time
- `amount`: -6–6 (1.5). binds: `time`, `pointer`, `scroll`, `intro`
- `radius`: 0.05–1.5 (0.6)
- `center`: [x, y] 0–1 ([0.5, 0.5])

### Gathers

#### `bloom`

`<Bloom>` · gather · T2 · passes 2. A soft glow spilling from the bright parts of the layers below.

- `intensity`: 0–3 (1). binds: `scroll`, `intro`, `pointer`
- `threshold`: 0–1 (0.1)
- `knee`: 0–0.5 (0.08). Soft transition around the luminance threshold
- `radius`: 0–1 (0.5)

- Installs with: `tone`.

#### `chromatic`

`<Chromatic>` · gather · T1 · passes 2. Split red and blue toward the edges of a lens or along a chosen direction.

- `amount`: 0–0.04 (0.008). binds: `scroll`, `intro`, `pointer`, `scroll-velocity`
- `mode`: `"radial"` | `"directional"` (`"radial"`). Lens fringes or a uniform directional split
- `angle`: -180–180 (0). shown when `mode` = `directional`; Direction in degrees in directional mode
- `falloff`: 0–4 (1.5). shown when `mode` = `radial`
- `center`: [x, y] 0–1 ([0.5, 0.5]). shown when `mode` = `radial`

#### `fluted-glass`

`<FlutedGlass>` · gather · T2 · passes 2. Reeded glass over the layers below: refraction per flute, dispersion, highlights.

- `size`: 6–400 (36). Flute width in CSS px
- `angle`: -90–90 (0). 0: vertical flutes; 90: horizontal
- `refraction`: 0–2 (0.5). binds: `scroll`, `intro`, `pointer`
- `dispersion`: 0–0.5 (0.12)
- `highlight`: 0–1 (0.3)

#### `pixelate`

`<Pixelate>` · gather · T1 · passes 2. Big square or round pixels of the layers below.

- `size`: 1–64 (12). binds: `scroll`, `intro`, `scroll-velocity`
- `shape`: `"square"` | `"circle"` (`"square"`). compile-time
- `gap`: 0–0.6 (0)

#### `progressive-blur`

`<ProgressiveBlur>` · gather · T2 · passes 2. Soften one edge of the layers below and keep the rest in focus.

- `edge`: `"bottom"` | `"top"` | `"left"` | `"right"` (`"bottom"`)
- `radius`: 0–48 (20). binds: `scroll`, `intro`, `pointer`
- `extent`: 0.05–1 (0.52). binds: `scroll`, `intro`

### History

#### `trail`

`<Trail>` · history · T2 · passes 3. The pointer paints a fading stroke over the layers below.

- `color`: one color token (`--color-primary`)
- `width`: 2–200 (28). binds: `scroll`, `intro`; Stroke width in CSS px
- `fade`: 50–5000 (700). τ: ms for the stroke to fade to 37 %
- `softness`: 0–1 (0.6). How far the stroke's edge feathers inward

## Recipes

| Recipe | Surface | Weight | Loops | Reads scroll | Needs | What it does |
| --- | --- | --- | --- | --- | --- | --- |
| `art-stage` | marketing | heavy | yes | no | — | A place for one picture of the page's own, drawn in 2D or WebGL. The stage owns the context, size, clock, pause, reduced motion and fallback; what is drawn is free |
| `edge-glint` | marketing | light | no | no | — | A single sweep of light along a surface on hover, focus or explicit activation |
| `marquee` | marketing | heavy | yes | no | — | A pausable logo rail with an inert decorative copy. Interactive children and reduced motion use one stationary, wrapping list |
| `motion-config` | app | light | no | no | `motion` | PotteryMotionConfig: Motion's MotionConfig with reduced motion taken from the motion base (system setting or data-motion="reduce"). Every recipe that uses Motion renders under it |
| `motion-highlight` | app | light | no | no | `motion` | A highlight shared by a segmented control, toolbar, menu or nav list that slides to the selected item (or the hovered and keyboard-focused one) with Motion's layoutId. The keyboard gets the same slide; instant under reduced motion |
| `number-roll` | app | light | no | no | `motion` | A number whose changed digits roll to the new value, written by @/lib/format (만/억, 원). Still on the first render, read as one value, tabular figures, instant under reduced motion |
| `parallax-depth` | marketing | light | no | yes | — | Three decorative layers move at different rates as a section passes; text and controls never move |
| `route-transition` | app | light | no | no | — | Pages cross-fade and the new one rises a little on navigation, with React 19.3's <ViewTransition> (routeTransition() for older React), and focus moves to the new page's heading. Cross-fade only under reduced motion |
| `scene-expand` | marketing | heavy | no | yes | — | A card's media grows to fill the stage as the page scrolls, while the title moves back |
| `scene-horizontal` | marketing | heavy | no | yes | — | Vertical scrolling moves a track of items sideways; focused items scroll into view |
| `scene-shader` | marketing | heavy | no | yes | — | A pinned stage whose shader props follow scroll progress directly |
| `scene-stack` | marketing | heavy | no | yes | — | Cards stack as the page scrolls; the ones behind scale down and darken |
| `scene-steps` | marketing | heavy | no | yes | — | A sticky visual whose effect props move from one step's preset to the next as step text scrolls past |
| `scene-text-scrub` | marketing | heavy | no | yes | — | A sentence whose words turn from muted to full text color as the page scrolls; read as written |
| `scroll-progress` | marketing | light | no | yes | — | A thin bar across the top that fills as the reader scrolls, on a CSS scroll timeline |
| `scroll-reveal` | marketing | light | no | yes | — | Blocks fade and lift into place as they scroll into view, on a CSS view timeline. Fully revealed once fully in view, and always visible without support or under reduced motion |
| `scroll-scene` | marketing | heavy | no | yes | — | A pinned stage whose layers, steps and effects follow scroll progress, on CSS view timelines and the effects runtime |
| `section-tone-shift` | marketing | light | no | yes | — | Background tokens and an effect's palette shift to the next section's as the boundary passes |
| `split-text` | marketing | light | no | yes | `motion` | A heading that rises into place word by word (Korean 어절 by 어절) or grapheme by grapheme the first time it scrolls into view. Read as one sentence, never hidden once seen, whole under reduced motion |
| `spotlight-card` | marketing | light | no | no | — | A card whose surface and border light up under a mouse or pen. Static on touch, listeners removed with one AbortController, the light hidden from assistive technology |
| `tilt-card` | marketing | light | no | no | — | A marketing card whose decorative picture tilts at most --motion-tilt degrees toward a mouse or pen; the card, its text and its controls stay flat. Flat on touch and under reduced motion |
