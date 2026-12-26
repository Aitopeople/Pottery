# Effects

An effect is a layer an agent or a person stacks inside `<EffectCanvas>` to draw a shader background, a mask
reveal, a material on a shape or a pointer response, with token colors, a still frame and a budget. Scroll
scenes and interaction recipes (`design-system/recipes`) use effects; they are not effects themselves.

This file is the contract the effects work is built against: the folders, `defineEffect`, the layer kinds and
how they become GPU passes, the bindings, the budgets, the runtime's behaviour, the registry metadata, the
standard GLSL chunks and what verify writes. Change it only together with everything that reads it. The
reasons behind each rule are in `docs/plans/몰입형 인터랙티브 계획.md` (3rd edition) and the research notes
it cites; the numbers come from `docs/research/몰입형 인터랙티브 조사 노트/shader_cost_probe.md`.

## Principles

| Principle | What it means |
| --- | --- |
| One shader when possible | A layer tree folds into one fragment shader. A pass is added only where a layer reads neighbours, the previous frame or a low-resolution field. Measured: four layers folded cost half of four passes |
| Budgets apply themselves | Every effect declares a tier (T0–T3). The tier sets its resolution, frame rate and governor; the agent picks looks, not numbers |
| Same input, same pixels | Every effect renders a still from `frame` and `seed`. One still serves reduced motion, the poster, verify's filmstrip and context loss |
| Tokens in, sRGB out | Colors are token variables. Gradients mix in OKLab, light adds in linear, output is sRGB with a dither that cannot be turned off |
| Never break the page | No WebGL2, a lost context, a failed compile: the poster shows and the page works. Nothing is fetched at runtime |
| Our own code | Every shader is written for Pottery from public techniques. Code under Commons Clause (React Bits), Prosperity (LYGIA) or CC BY-NC-SA (Shadertoy's default) is never copied |
| The agent sees what it made | verify renders a filmstrip of stills over time and scroll, so an agent reviews and fixes its own effect |

## Folders

```
design-system/components/effects/        the runtime, a registry:lib item named `effects`
  runtime/*.ts                            mount, compile, clock, sizing, uniforms, bindings, pointer,
                                          governor, context, textures, preprocess
  std/*.ts                                standard GLSL chunks (below), each a tagged template; what documents and
                                          measures them (docs, costs, reference, testing) is not installed
  canvas.tsx                              <EffectCanvas> (its <PauseToggle> comes from the motion base)
  define.ts                               defineEffect, layer()
  shape.ts                                what the shapes placed by props share: units, combining
  registry-item.json
design-system/effects/<name>/            one catalog effect
  <name>.ts                               defineEffect(...) and its layer component
  <name>.stories.tsx                      a story per state; tags: ["immersive"]
  effect.md / effect.ko.md                the spec: what it draws, props and ranges, tier, when not to use it
  registry-item.json                      authoring metadata (below)
design-system/effects/techniques/*.md    technique cards an agent reads before writing an effect
design-system/effects/std/REFERENCE.md   generated from std/docs.ts (+ REFERENCE.ko.md)
```

Effect names are kebab-case and say what is drawn: `mesh-gradient`, `light-trails`, `reveal`. The layer
component is the PascalCase name: `<MeshGradient>`, `<LightTrails>`, `<Reveal>`.

### Where `pottery add` installs

| Item | Installs to | Imported as |
| --- | --- | --- |
| `effects` (runtime) | `src/lib/effects/…` | `@/lib/effects` |
| an effect | `<components.dir>/effects/<name>.ts` | `@/components/ui/effects/<name>` |
| a recipe | `<components.dir>/recipes/<name>.tsx` | `@/components/ui/recipes/<name>` |

Every effect depends on `effects`, which depends on `motion-base`. `pottery add effect <name> --as <new-name>`
copies a catalog effect under a new name as the start of a custom effect: the files, the `defineEffect` name and
the layer component are renamed (`grain` → `film-grain`, `Grain` → `FilmGrain`), the first line says
`// pottery: film-grain started as a copy of grain@<version> …`, and the copy is the product's own code, so it is
not recorded in `pottery.lock` and `add` or `update` never overwrite it.

The tsconfig a product or this design system typechecks with needs one `paths` line per effect and recipe
(`@/components/ui/effects/<name>` → its file): a wildcard cannot express `effects/<name>/<name>.ts`.
`design-system/test/tsconfig-paths.test.ts` fails with the line to add.

## `defineEffect`

```ts
export const meshGradient = defineEffect({
  name: "mesh-gradient",
  kind: "generator",                 // see Layer kinds
  tier: "T1",                        // see Budgets
  description: { en: "Soft color fields drifting into each other", ko: "부드러운 색면이 서로 흘러드는 그라디언트" },
  mood: ["calm", "premium"],         // free tags the agent filters by
  props: {
    colors:     { type: "colors", default: ["--color-primary", "--color-info", "--color-surface-inverse"], min: 2, max: 8 },
    count:      { type: "int", default: 5, range: [2, 8] },                   // runtime: fixed loop of 8, gated
    swirl:      { type: "number", default: 0.3, range: [-1, 1], step: 0.01, bindable: ["pointer", "scroll"] },
    distortion: { type: "number", default: 0.5, range: [0, 1], recompile: { crosses: 0 } },
    speed:      { type: "number", default: 0.4, range: [0, 2] },
  },
  uses: ["color.oklab", "color.ramp", "noise.hash"],                         // standard chunks only
  cpu: (props, frame) => ({ anchors: meshAnchors(props.count, props.seed, frame.time) }),  // once per frame
  extra: { anchors: { type: "vec2[]", size: 8 } },                           // uniforms the cpu step fills
  glsl: /* glsl */ `
    vec4 effect(Ctx c) { … }        // p_<prop> for props, x_<name> for extra, Ctx below
  `,
  still: { frame: 1200 },            // the default still (ms)
  firstFrameOffset: 800,             // so frame 0 already looks finished
  reveal: "alpha",                   // how the layer appears with the canvas's intro: "alpha" | "radius" | "height" | "none"
  themes: { light: "ink" },          // the GLSL draws "ink on paper" in a light theme (it reads c.dark)
});
export const MeshGradient = layer(meshGradient);
```

| Field | Rule |
| --- | --- |
| `props` types | `number`, `int`, `boolean`, `enum` (`options`), `vec2`, `color` (one token variable), `colors` (token variables, `min`/`max`), `ramp` (stops of `{ color, at }`), `shape` (another shape layer's id, below) |
| `range` | Required on `number` and `int`. Values outside it are type errors in the layer component and clamped at runtime |
| `compileTime: true` | The value is part of the shader's source (a style choice, a count that changes the loop's shape). Changing it recompiles |
| `recompile: { crosses: x }` | Recompile only when the value crosses `x` (a feature that is off at 0). Not allowed on a prop that has a binding |
| `bindable` | Which bindings the prop accepts (`time`, `pointer`, `scroll`, `intro`, `scroll-velocity`). Default: none |
| `showWhen` | Prop metadata such as `{ prop: "mode", equals: "directional" }`. The dashboard shows the control only for that option of an always-visible enum. The value is preserved when hidden |
| `timeInputs` | Effect metadata naming the numeric props driving automatic playback. When all are zero this layer stops the clock. A binding counts as potentially active. Omit for an unconditional clock. This never disables input, a settling CPU response or a different layer |
| `uses` | The standard chunks the GLSL may call. Nothing else is included |
| `cpu` / `extra` | Values that are the same for every pixel are computed on the CPU once per frame and sent as `x_<name>`. `cpu(props, frame, state)`: `state` is an object kept for the layer while it is mounted (a pointer trail keeps its points there) |
| `preprocess` | CPU work done once, outside the frame loop, and cached page-wide: text or an SVG turned into a field texture (below) |
| `reveal` | Generators only. The compiler applies it to the layer's result, so it holds wherever the layer is used (drawn, as a mask, through a transform): `alpha` multiplies by `Ctx.reveal`, `radius` opens from the centre and `height` rises from the bottom (`finish_applyReveal`, brought in without `uses`). An effect that declares one may not read `c.reveal`: that would apply it twice. To place the intro by hand, declare `none` and read `c.reveal`; every other kind does that |
| `themes` | A declaration, not something the runtime applies: `{ light: "ink" }` says the GLSL turns light on dark into ink on paper in a light theme, `{ light: "own" }` that it has another treatment of its own. The picture is the code's `c.dark` branch. The compiler checks both ways (declared without reading `c.dark`, or `c.dark` read without declaring, is an error) and the registry item repeats it, so `find`, `info` and the skill can tell an effect that adapts from one that belongs on a surface dark in both themes |
| `lit` | Generators only. The effect draws light, not paint: in a dark theme its color reaches the page as bright as it was computed, even where its alpha is low (Runtime, Output). `themes: { light: "ink" }` implies it; declare it on a light that draws the same in both themes (`neon`). Leave it off shapes, text, solid fields and grain: their alpha is coverage |
| `edges` | The effect draws fine detail that has to stay sharp: dots, lines, stars, hard-edged cells (`dot-field`, `halftone`, `overprint`, `line-waves`, `light-trails`, `starfield`, `neon`, `metaballs`, `pixelate`, `dither`, `grain-gradient`). Its canvas renders at the screen's own resolution while the GPU keeps up (Numbers, Governor). A `shape`, and an effect drawn along one, count without it. Leave it off soft fields: they look the same and cost up to 3.5 times the pixels |
| `budgetWhen` | `tier` is how the effect renders and what its most expensive configuration costs. An entry `{ props, as }` (flow-field: `budgetWhen: [{ props: { levels: 1 }, as: "T1" }]`) says that with these compile-time prop values the layer counts as the lower tier `as` in the page budget (its cost and the one-T2-per-viewport rule). It still renders as its `tier`. Declare one only with a measurement of that configuration's story inside the lower tier's limit |
| `pointerWhen` | For an effect whose GLSL reads `c.pointer` only behind a prop: the configurations in which it follows the pointer (ripple: `pointerWhen: [{ props: { follow: true } }]`). The probe's `pointer`, and so verify's `pointer-responds`, are true for a layer only in those configurations (a bound prop counts as matching). Without it, reading `c.pointer` means following the pointer in every configuration |
| `input` | Gathers only: a smaller texture, its mip filter, and the color below as a value beside it (Layer kinds, "A gather's input") |
| `glsl` | One function named `effect` with the kind's signature, plus helpers. The compiler prefixes every name with the layer's position (`l3_`), so two layers of the same effect never clash and canvases of the same structure share a program. Standard chunk names are not prefixed; they are unique across the chunks |

The compiler rejects: an include outside `uses`, a call to a standard function its `uses` do not list, a loop
without a constant bound, loop steps above the tier's bound (T0 and T1: 24, T2: 64, T3: 128; nested loops
multiply), `noise.warp1` or `noise.warp2` in a T0 or T1 effect, a `fract(sin(...))` hash, `texture()` on
anything but the kind's declared inputs, `c.reveal` in an effect whose `reveal` the compiler applies, `c.dark`
without `themes` (and `themes` without `c.dark`), and more than 16 KB of uniforms. A color literal other than black,
white and transparent is a warning in `Plan.warnings`. A still that renders differently twice is caught by
verify, which renders.

### Shape props

A prop of `type: "shape"` takes the id of a shape layer in the same canvas (it has no default). The GLSL calls
`p_<name>(c)` for that shape's signed distance in CSS px (1e5 when none is named) and `p_<name>_edge(c)` for its
edge gradient, 0 on the outline rising to 1 deep inside (−1 when the shape has none). A shape gives an edge
gradient by defining `float edge(Ctx c)` beside `effect`. The compiler brings the named shape's code into every
pass that reads it, even when the shape is hidden, and rejects a name that is not a shape, a shape with a
transform, a layer naming itself and a loop of names. The name is part of the shader's structure: changing it
recompiles. Materials read their outline this way (`<Neon shape="title" />`); shapes combine through one
(`<ShapeCircle with="other" smooth={40} />`). A shape placed by props takes its `units`, `with`, `combine` and
`smooth` from `placedShapeProps` and `placedShape` (`shape-circle` is the shortest example).

### Preprocess

```ts
preprocess: {
  textures: ["field"],                                  // sampled as t_field with texture or texelFetch
  measure({ layer, props, container }) {                // cheap: at mount, on resize, when fonts load
    return { key, extra: { frame }, element, data };    // extra → x_<name>; element gets data-effect-live
  },
  async make({ layer, props, container }, measured) {   // once per key, cached page-wide (8 keys)
    return { field: { width, height, data } };          // RGBA8, bottom row first
  },
}
```

A preprocess texture is RGBA8 without mipmaps. While it loads, keep the poster and the DOM source.
On failure the canvas reports `texture` and sleeps. Changing the source key retries preparation.
Once a complete frame is submitted, the source returned by `measure` as
`element` carries `data-effect-live`, so the page can hide its own copy of the text or logo only then
(`data-effect-live:text-transparent`: the letters go; the element, its selection and its focus ring stay. `invisible`
or `display: none` would stop the canvas drawing it). `runtime/preprocess.ts` holds the helpers: `findAnchor` (the element marked
`data-effect-anchor="<layer id>"`), `rasterText`, `rasterSvg` (inline or same-origin only, nothing fetched),
`fieldTexture` / `fieldTextureAsync` (R signed distance ±range px with 0.5 on the edge, G a Poisson edge gradient,
B coverage) and `anchorPreprocess` (a shape placed on an element's box).

## Layer kinds

| kind | GLSL signature | Reads | Folds into one shader | Examples |
| --- | --- | --- | --- | --- |
| `generator` | `vec4 effect(Ctx c)` | nothing | yes | gradients, noise fields, rays |
| `shape` | `float effect(Ctx c)` (signed distance in px) | nothing | yes | circle, rounded box, text mask |
| `pointwise` | `vec4 effect(Ctx c, vec4 below)` | the color below, at this pixel | yes | grain, vignette, duotone, tone, halftone, reveal |
| `warp` | `vec2 effect(Ctx c, vec2 uv)` | coordinates | yes; consecutive warps fold into one | swirl, ripple, polar |
| `gather` | `vec4 effect(Ctx c, sampler2D below)`; with `input.sharp: "inline"`, `vec4 effect(Ctx c, vec4 below, sampler2D field)` | neighbours below | no: what is below renders to a texture first | pixelate, chromatic, bloom, fluted glass, progressive blur |
| `history` | `vec4 effect(Ctx c, sampler2D below, sampler2D prev)` | the previous frame | no: ping-pong buffers | trail, simulations (later) |

### A gather's input

A gather reads one texture of the layers below, the canvas's size, with mipmaps when its GLSL calls `textureLod`.
`input` changes what it is given:

```ts
kind: "gather",
input: {
  scale: 0.5,          // 1 (default) | 0.5 | 0.35: the texture's size, of the canvas
  mipmaps: "nearest",  // false | "linear" | "nearest"; default "linear" when the GLSL calls textureLod, else false
  sharp: "inline",     // "texture" (default) | "inline"
},
```

- `sharp: "inline"`: the effect is `vec4 effect(Ctx c, vec4 below, sampler2D field)`. `below` is this pixel's color
  under the layer, computed in the effect's own pass, so the image stays sharp whatever the texture's size;
  `field` is the texture. The layers below are drawn twice, once folded into the effect's pass and once into the
  texture (1 + scale² of their work: 1.25 at 0.5). The pass count is a plain gather's.
- `vec4 prefilter(Ctx c, vec4 below)`, beside `effect` in a gather with `sharp: "inline"`: the compiler applies it
  to every pixel as the texture is written, before its mipmaps are built. A bloom keeps only the light above its
  threshold there, so wide dim areas do not glow.
- `mipmaps: "linear"` blends two neighbouring levels on every read (`LINEAR_MIPMAP_LINEAR`); `"nearest"` reads
  one level (`LINEAR_MIPMAP_NEAREST`; a fractional LOD rounds, and the compiler warns about a level that is not
  a whole number). Measured on SwiftShader: building the chain costs about 14× the baseline at the canvas's size
  and a quarter of that at 0.5; a read that blends two levels costs about 4.5×, one that does not 1–2×.
- Without `sharp: "inline"`, `scale` and `mipmaps` apply to the one texture the effect reads: a soft copy, with
  nothing sharp beside it (and the layer's opacity and mask mix against that copy).
- When the layers below hold a gather they cannot fold into the effect's pass (rule 3 below). They render to a
  full-size texture first, and both `below` and the field read it: one pass more, reported in `Plan.warnings`.
  The picture is nearly the same; the field then averages that texture's texels, where a folded field samples the
  layers at its own pixel centres, so a light a pixel or two wide weighs differently.
- A smaller texture is not the canvas's size: take texel coordinates from `textureSize(field, 0)`, not `c.res`.

Colors between layers are premultiplied linear RGB. `Ctx` gives every layer:

```glsl
struct Ctx {
  vec2 uv;        // 0–1 over the canvas, y up, after the warps above this layer
  vec2 px;        // pixel coordinates in CSS px
  vec2 res;       // canvas size in CSS px
  float aspect;
  float time;     // seconds, wrapped to [0, 1000)
  float seed;
  float reveal;   // 0→1, the intro binding
  float progress; // 0→1, the scene or the canvas’s own pass through the viewport
  vec2 pointer;   // uv of the smoothed pointer; (-1,-1) when there is none
  float dark;     // 1 in a dark theme
  float pixelRatio; // px of this pass per CSS px
};
```

A pattern that must not warp or move with the layers below takes its cells from `gl_FragCoord`, which counts the
pixels of the pass: how many there are per CSS px depends on the screen, the budgets and the governor. Divide by
`c.pixelRatio`, so the pattern looks the same size everywhere. A random cell can have any size
(`gl_FragCoord.xy / (1.5 * c.pixelRatio)`, `grain`). A regular pattern needs whole pixels, or its cells come out
uneven: `max(1.0, floor(size * c.pixelRatio + 0.5))` pixels each (`dither`).

### Layer props every layer has

| Prop | Values |
| --- | --- |
| `id` | Names the layer for `mask` |
| `blend` | `normal`, `multiply`, `screen`, `overlay`, `soft-light`, `add`, `difference`, `color` (in linear RGB, straight alpha) |
| `opacity` | 0–1. At 1 the compiler leaves out the mix |
| `visible` | `false` hides a layer at no cost; it can still be a mask. Do not hide with `opacity={0}`: that still draws |
| `mask` | Another layer's `id`; `maskMode`: `alpha` (default), `luma`, `invert` |

### How a tree becomes passes

1. Walk the layers bottom to top. Generators, shapes, pointwise layers, blends and masks become calls in one
   fragment shader. A run of warps becomes one coordinate function applied before the layers above it.
2. A **pass boundary** is made only by: a `gather` or `history` layer; a tier-T2 field (rendered smaller,
   then composited); a layer transform (rotate or scale); a mask read through warped coordinates. An identity
   transform makes nothing.
3. One pass holds at most one `gather`, and never a `gather` together with a `warp` above it. (A warp among
   the layers a gather with `input.sharp: "inline"` folds in is part of what it reads, and stays with them.)
4. **Passes = 1 + gathers + 2 × histories + T2 fields + transforms + masks read through warped coordinates +
   warps placed directly above a gather + gathers with `input.sharp: "inline"` over layers that hold a
   gather.** A history layer needs what is below it as a texture and its own
   ping-pong pass. The compiler reports the exact count (`plan.passes.length`) before compiling, so the agent,
   Drift and verify know it from the source.
5. A pass below every animated layer is marked `cacheable`: it renders once and is reused. This adds no pass.
   When nothing changes, the frame loop stops and the last frame stays.

The runtime's vertex shader draws one full-screen triangle and writes `v_uv`. Two blend modes differ from CSS
on purpose: `color` keeps the backdrop's OKLab lightness instead of CSS's luma, and `add` composites with
source-over alpha.

Intermediate buffers are RGBA16F (`EXT_color_buffer_float`); without it, RGBA8 holding `x/(1+x)` and a dither.
The program cache is keyed by the tree's structure (kinds, order, blends, masks, `visible`, opacity at 1 or
not, compile-time values), never by colors or speeds; four programs are kept per page and the same structure
is shared between canvases.

## Colors

Colors are token variables, and the token says what the color may carry. Pick by what the color is in the
picture, not by how it looks in one theme.

| The color is | Token | Text on it |
| --- | --- | --- |
| A colored area that text may sit on (a gradient's fields, a band) | `--color-decor-1` to `3` | `text-fg` (7:1 or more, held by the token build) |
| The same, where secondary text sits too | `--color-decor-1-soft` to `3-soft` | `text-fg` and `text-fg-subtle` (4.5:1 or more) |
| The page showing through | `--color-surface`, `--color-surface-subtle` | any text token |
| A point of light or ink (a pointer light, a trail, a mark) | `--color-decor-glow` | none: it is not a background |
| A strong accent with no text on it (a horizon, a panel without copy) | `--color-primary`, `--color-info`, `--color-success` | none |
| Text or a mark the canvas draws (`text-mask`, `svg-mask`) | `--color-fg`, `--color-primary-fg` and the other `*-fg` | it is the text: 4.5:1 on the section (`text-in-effect`) |
| A veil under text that sits over an effect | `bg-scrim`, `from-scrim` (`--color-scrim`, the surface at 80 %) | `text-fg` |

Two families are not for areas: `*-line` tokens are borders (secondary text fails on them at 2.8:1), and
`--color-glow-1` to `3` (blue, amber, green) are light that hardly changes with the theme, so a field of them is
as bright on a dark page as on a light one. The chart series `--color-graphic-*` are for charts only. An effect that is light on dark (`aurora`, `light-trails`) may use them as
light; it then declares `themes` and draws the light theme itself.

## Bindings

A number or vector prop that lists the binding in `bindable` takes an object instead of a value:

```ts
type Binding =
  | { bind: "time"; speed?: number }                                       // value + time * speed
  | { bind: "pointer"; axis: "x" | "y" | "xy"; to: [number, number]; smoothing?: number }
  | { bind: "scroll"; scene?: string; from?: [number, number]; to: [number, number]; ease?: Ease }
  | { bind: "intro"; duration?: "fast" | "slow" | number; to: [number, number]; ease?: Ease }
  | { bind: "scroll-velocity"; to: [number, number]; decay?: number };
type Ease = "linear" | "in" | "out" | "in-out";
```

| Binding | Source | Under reduced motion |
| --- | --- | --- |
| `time` | the canvas clock | the still frame |
| `pointer` | one passive window listener, exponential smoothing `1-exp(-dt/τ)`, only on `(hover: hover) and (pointer: fine)` | off (the `to[0]` value; on a `vec2` prop, its default) |
| `scroll` | `scrollY` read once per frame; scene offsets measured only on resize and when a scene enters | the end value |
| `intro` | 0→1 when the canvas first shows, ease-out by default, 1.2 s (`fast`) or 2.4 s (`slow`) | 1 at once |
| `scroll-velocity` | scroll speed with decay | off |

Units: `smoothing` and `decay` are time constants in ms; a numeric `duration` is ms (`fast` = 1200, `slow` =
2400); `scroll-velocity` maps 0–3000 px/s to `to`. A `scroll` binding without a scene, and `Ctx.progress` on
a canvas without one, follow the canvas's own pass through the viewport: 0 when its top meets the viewport's
bottom, 1 when its bottom leaves the top. A missing named scene uses that same fallback. A reduced layout holds the end state.

On a `vec2` prop every binding gives a vec2. `time`, `scroll`, `intro` and `scroll-velocity` have one number and
give it to both axes. `pointer` drives the axis it names (`xy`: both), and each axis rests at the prop's default
for that axis instead of `to[0]`: with no pointer, under reduced motion, in a still, and on an axis the binding
does not name.

Bindings never read styles in the frame loop: no `getComputedStyle`, no `getBoundingClientRect`.

## `<EffectCanvas>`

```tsx
<EffectCanvas
  poster="tokens"           // "tokens" | "still" | "--color-surface" | { src: "/local/path.webp" }
  label={undefined}         // a string makes it role="img"; without one it is aria-hidden
  scene="hero"              // the ScrollScene whose progress feeds `scroll` bindings and Ctx.progress
  pauseControl="auto"       // "auto" for autonomous playback, "none" for an external control
  pauseKey="launch-hero"    // optional per-tab pause memory, defaults to scene
  seed={0}                  // Ctx.seed, so two canvases of one effect can differ
  className="absolute inset-0"
>
  …layers…
</EffectCanvas>
```

The container carries `data-slot="effect-canvas"`, `data-effect-id` (the probe's id),
`data-state="poster|compiling|live|still|paused|unavailable"`, `data-tier` (the highest tier inside),
`data-passes` and, under `prefers-reduced-transparency`, `data-reduced-transparency`.

- `poster="tokens"` paints a CSS gradient of the same colors; `"still"` will use a still frame that
  `pottery build` renders (phase 2: until then it paints the token gradient and sets `data-poster="still"`); a
  `src` must be a local file.
- For a text or SVG source, pair its DOM foreground with a solid poster such as `poster="--color-surface"`. A gradient made from the ink or light of the shader can hide that same ink when WebGL is unavailable. `onAvailabilityChange` reports whether effect-dependent controls can run. Avoid removing focused controls during a short recompile.
- When several layers set `still` or `firstFrameOffset`, the canvas uses the largest of each.
- `<PauseToggle>` is a Base UI Toggle with `aria-pressed`. Its name stays "Pause animation" / "애니메이션
  일시정지" in both states, as the Toggle spec asks; while paused its tooltip says "Play animation" /
  "애니메이션 재생". Give independent canvases distinct keys. Without a key or session storage,
  the choice lasts until unmount. Reduced motion and forced colors preserve the user's pause.
- Direct scroll and pointer input wake a resting canvas. A CPU step that reads only the pointer
  can declare `cpuInput: "pointer"` and call `frame.requestFrame?.()` while its response is settling.
  GLSL time and time bindings still drive autonomous playback. A finite reveal stops at its end.
- Forced colors release the context and show the DOM with its poster. Keep all actions in the
  foreground. Check that a positioned caption cannot cover the pause button.

## Budgets

The budgets are times on a real GPU. A weak integrated one stands in for the slow end of what a page has to
run on: the two-core Radeon in a Ryzen 7 9800X3D. No laptop or phone has been measured against them yet. At 1280×720:

| Budget | Time | Why |
| --- | ---: | --- |
| A T1 layer | 3.2 ms | At the page's 2.4 M pixels, half of a 60 fps frame. Below that size T1 has no governor to fall back on |
| A canvas, or a T2 layer | 6.4 ms | At 2.4 M pixels, half of a 30 fps frame. A T2 canvas lowers its resolution when frames run long |

`node design-system/scripts/effects-gpu-cost.mjs` measures the generators and the looks of `pottery-immersive`
against them in about twenty seconds. Run it on an integrated GPU before changing a budget. Measured 2026-12-23; the
loops are test shaders, not in that script:

| At 1280×720 | Integrated GPU | SwiftShader, × baseline |
| --- | ---: | ---: |
| `mesh-gradient` | 0.9 ms | 4.6 |
| `metaballs` | 1.4 ms | 8.8 |
| `aurora` | 2.1 ms | 9.3 |
| `starfield` | 2.9 ms | 6.3 |
| `plasma-volume` | 3.3 ms | 7.9 |
| `aurora-volume` | 3.5 ms | 27.6 |
| `aurora`, `bloom`, `grain` | 4.3 ms | 30.6 |
| Halftone print, the costliest look | 5.4 ms | 17.0 |
| 24 value-noise steps at full resolution | 8.3 ms | 15.6 |
| 64 value-noise steps in a T2 field | 5.8 ms | 11.2 |
| 128 value-noise steps in a T2 field | 11.2 ms | 21.2 |

### Tiers

Use a tier to plan a composition before rendering it. The dashboard shows the highest declared
tier among the layers the canvas draws. The compiler counts actual passes separately. A layer's
cost is a weight (T0 = 0, T1 = 1, T2 = 3, T3 = 5). A matching `budgetWhen` can lower that
weight while keeping the layer's rendering strategy.

| Tier | Intended work | Cost | Verification |
| --- | --- | ---: | --- |
| T0 | Static canvas | 0 | Check that it rests after drawing |
| T1 | Standard field or filter | 1 | 12× the baseline per layer |
| T2 | Costlier field or filter, with adaptive resolution | 3 | 48× the baseline per layer |
| T3 | Exceptional work such as simulation, by explicit request | 5 | Review on target devices and provide a poster for coarse pointers |

T2 generators render a half-size field. A gather sets its own input scale. For example, Bloom
uses a half-size field and Progressive Blur uses a full-size input. Both can take two passes over
a generator. Chromatic can also take two passes and remain T1.

`pottery verify` runs where there may be no GPU, so it compares the time to draw the **whole canvas** with a
baseline pass on SwiftShader, a CPU renderer. The baseline is a flat gradient with one `sin`, compiled with the
same uniform block, sRGB conversion, premultiplied alpha and dither; at 1280×720 those shared steps take about
half the baseline time. The ratio stands in for the times above, and only roughly: the CPU overprices texture reads
(`bloom`, `progressive-blur`) and underprices long loops, up to eight times against each other. So:

- 12× sits between the costliest T1 effect measured within 3.2 ms (9.3×) and the cheapest shader over it (13.3×).
- 48× sits between the costliest stack measured within 6.4 ms (30.6×) and a raymarch far over it (79.5×, 28 ms).
- What a loop hides from the ratio, the compiler sees: a loop over its tier's steps and a domain warp at full
  resolution are **warnings**, which verify reports as `effect-tier`. They were compile errors until 0.7.4.

They were 8× and 32× before that, set on SwiftShader alone. `std/costs.ts`, the cost lines in `std/REFERENCE.md`
and the technique cards are on a bare scale, a chunk against a flat gradient with no tail: compare them with each
other, and read the caps there as about 24× and 96×. For scale on it: 5-octave fbm 10.6×, six inverse-distance
points 3.3×, voronoi 13.6×, one-level domain warp 29.9×, two-level 47.2×. Check frame pacing and battery use
separately on the target device.

`pottery verify` measures each canvas in the stills of the default row. For each still the runtime times ten
rounds of the baseline over one pixel (what a read-back costs), the baseline pass and the frame, in turn; the
read-back is set aside and the drawing scaled to 1280×720. The canvas's ratio is the median of the hundred
frame-to-baseline ratios of ten stills, with their quartiles, so a load that slows both leaves it where it was.

For a composition, count 12× for a T0 or T1 layer and 48× for a T2 layer after `budgetWhen`. Subtract
one baseline for each layer folded into another pass. Cap the result at 48×. A T3 layer leaves it unbounded.
For instance, a T1 generator and Chromatic in two passes allow 24×. The same generator and Bloom allow 48×.
`pottery verify` reports an `effect-tier` warning for the following cases.

- The median exceeds the ceiling by more than 25% or the lower quartile exceeds the ceiling.
  Smaller overruns with a lower quartile inside the ceiling are recorded as **at the edge** in
  `filmstrip.json` and in `--effect` output. A measurement can raise the tier. A low value keeps
  the declared tier because the benchmark includes the optimizations already applied.
- A loop runs more steps than its tier is meant to, or a T0 or T1 effect uses `noise.warp1` or `noise.warp2`.
- A T0 canvas keeps a frame loop on the live page. The check is whether it rests after drawing.
- Timing is missing for a still. The measured tier remains unknown.

### Numbers

Measured on SwiftShader and an Intel Iris Xe at 1280×720 where a row does not say otherwise.

| Budget | Value |
| --- | --- |
| Device pixel ratio | 1.5 for fields and gradients; 2 for a canvas with edges: a shape, a text mask, or an effect with `edges` |
| Pixels per page (all canvases) | 2.4 M on a fine pointer; 1.2 M on a coarse pointer or with `saveData`. Above it, scale by the square root of the ratio. Longest side ≤ 2400. This is a canvas's base size |
| Pixels with edges | 8.3 M together, a 4K screen; 3 M on a coarse pointer, nothing extra with `saveData`. Longest side ≤ 4096. A 3024×1964 laptop screen draws its text, dots and lines pixel for pixel; the base alone made it 1922×1248. Texture passes without edges, and scaled fields, stay at the base size |
| Frame rate | Target 30 for canvases with only `time` bindings; 60 when a `pointer` or `scroll` binding is live. A canvas draws on every n-th refresh, so the rate is a whole fraction of the display's: up to about a third over the target, else the next one down. At 60, 75, 90, 120, 144 and 165 Hz: 60, 75, 45, 60, 72 and 55 for 60; 30, 37.5, 30, 30, 36 and 33 for 30. Time always advances by timestamps |
| Off screen, hidden tab | Stopped (the last frame stays) |
| WebGL contexts | 1 per page by default, 2 at most. A canvas far off screen gives its context back and shows its poster; measured: the 17th context makes the oldest one lost |
| Passes per canvas | 3 |
| Per viewport | at most one T2 layer |
| Per canvas | cost T1 = 1, T2 = 3, T3 = 5, total ≤ 6. Eight full-size T1 generators in one canvas measured 10 to 17 ms |
| On screen together | cost ≤ 8 over the canvases one viewport can show at once. A canvas off screen is stopped, so one further down the page does not count. A fixed canvas counts everywhere, a sticky one along the block it travels in |
| Per page | at most one T3 layer. A layer counts as its tier, or as the lower one a `budgetWhen` entry names for its configuration (flow-field with one warp level is drawn as a T2 field and counts as T1) |
| fbm octaves | 5 (3 on a coarse pointer), rotated per octave |
| Domain warp | `noise.warp1` and `noise.warp2` in a T2 field; at full resolution the compiler warns. On the integrated GPU, full resolution against a T2 field: `warp1` 2.3 and 0.9 ms (2 octaves), 5.5 and 1.7 ms (5); `warp2` 5.4 and 1.7 ms (3), 9.0 and 2.6 ms (5). On SwiftShader at full resolution by octaves: `warp1` 10× (1), 14× (2), 19× (3), 21× (4), 27× (5); `warp2` 24× (2), 33× (3), 38× (4), 48× (5). |
| Ray marching | 64 steps (T3: 128), with an early exit |
| Texture reads per pass | 8 |
| Loops | constant bounds; 24 steps in T0/T1, 64 in T2, 128 in T3, nested loops multiplied. More is a warning, and over 256 a compile error. A count set by a prop loops to a constant ≤ 8 and is gated at runtime, so changing it does not recompile. Trails keep 16 points (15 segments) |
| Blur and bloom | `bloom` first isolates linear luminance with a soft knee in a half-resolution mipmapped field. The sharp source supplies the local highlight. Four central and four axial samples form the broader halo. A generator takes two passes. `progressive-blur` keeps the sharp area of a full-resolution input and widens its filter toward one edge. Neither layer reads the clock. |
| Uniforms | one uniform block per program, ≤ 16 KB (the WebGL2 minimum; desktops report 64 KB). Over it, a compile error that says to use fewer layers |

### Governor

The governor moves a canvas around its base size when frames run long or short.

- **T2 and T3**: 20 frames over 40 ms scale the render by ×0.85, not below 0.5. 180 frames under 18 ms scale it
  back by ×1.1.
- **A canvas with edges, any tier**, starts at the screen's resolution. 20 frames over 0.6 of the frame interval
  (10 ms at 60 fps, 20 ms at 30) bring it down by what the overrun calls for, to the base at most. 180 frames under
  0.45 of it bring it back up. On the two-core Radeon at 2992×1954, `dot-field` keeps its size, and `line-waves` and
  `metaballs` settle at 0.85 of it.

A slow frame counts one, any other takes back a half, so only a load of more than a third of recent frames adds up.
One frame in twenty may be late on the way up. A raise that fails within 900 frames doubles the wait for the next
one, up to 32 times, and no scale is final. The GPU time runs from submitting the frame to the last poll that saw it
unfinished: a busy main thread does not count against the GPU.

## Runtime behaviour

- **Compile**: with `KHR_parallel_shader_compile`, compile and link without waiting, poll completion each
  frame and swap the new program in when it is ready. The old frame or the poster stays until then. Measured:
  a domain-warp shader blocked the main thread for 221 ms when compiled synchronously and 0 ms with the
  extension. Without it (Firefox, SwiftShader), compile when the canvas comes within 200 px of the viewport,
  before it is seen.
- **Context**: `alpha`, `premultipliedAlpha`, no antialias, depth or stencil. On `webglcontextlost`, prevent
  the default, stop, show the poster; on `webglcontextrestored`, rebuild everything from the layer tree. Three
  losses in 30 s and the canvas stays on its poster. A page-wide failure (no WebGL2, no context, out of
  memory) is remembered, and later canvases go straight to their posters.
- **Precision**: `highp` in fragments (mediump measured at 10 bits on SwiftShader). Time is wrapped to
  [0, 1000) on the CPU.
- **Color**: a token variable is read as a computed color through a hidden probe element (Pottery's tokens are
  `light-dark()` values, which a custom property returns unresolved), with a 1×1 canvas as the fallback, then
  converted to OKLab, and read again when the theme or color scheme changes. Hues are unwrapped only for ramps
  that interpolate in OKLCh (`color_rampLch` in `color.ramp`).
- **Output**: premultiplied alpha. A lit layer straight on the canvas (`lit`) is converted before its mask, opacity and
  blend: in a dark theme, where nothing lies under it, its alpha rises to its brightest channel, so the browser shows
  the light as computed instead of dimming it by a low alpha. Every other layer's alpha is coverage. The last line of every program adds ±0.5/255 interleaved-gradient-noise
  dither. `grain` is a separate, visible effect.
- **Reduced motion**: the clock stops on the still; `intro` is 1; `pointer` and `scroll-velocity` are off;
  `scroll` takes the scene's end value. `prefers-reduced-transparency` swaps glass and blur for opaque fills.
- **Pause**: the toggle stops the clock; the canvas keeps its frame.
- **Errors**: the runtime logs to the console with the prefix `[effects] <canvas id>:`, once per message.

## Inspecting a change

Use a story with a source that exposes the property being changed. `EffectStudy` lets a reader remove the filter from the same scene. In the dashboard use Compare settings to see the authored stack and the edit at matching time and progress. These are separate checks. Keep a crisp edge for channel separation, isolated highlights on a dark field for bloom and a detailed foreground for blur. Keep captions and controls outside the artwork.

The optional dashboard editor reads the layer definitions through the preview bridge. It changes only the mounted preview. A bound prop remains read-only. Do not put editor dependencies in a production canvas.

Run `pnpm exec node design-system/scripts/verify-immersive.mjs <dashboard-port> <profiles...>` against a Korean install with the relevant stories. Select `filters` or `editor` for layer changes, `mobile` for touch edits and narrow control placement, `fallback` for user-selected posters, forced colors and unavailable WebGL, `idle` for clocks, `pointer`, `glint` or `links` for input and `scroll` or `scenes` for geometry. Use real input for velocity, settling and keyboard or pointer checks. A still cannot demonstrate those behaviors. In the no-GPU run the verifier reads overlapping DOM text against the visible poster. A low contrast result is a `text-over-effect` error with rule `poster-contrast`. Inspect icons and offscreen text separately.

After building, run `pnpm exec vitest run --project slow design-system/test/immersive-looks.slow.test.ts` for changes to the channel separation or soft edge examples in `pottery-immersive`. This checks their documented layers with and without the filter in light and dark Chromium. A skipped test gives no rendering evidence.

## Stills and verify

- `frame` (ms) and `seed` decide a still. `firstFrameOffset` is added, so frame 0 already looks finished.
- verify sets `window.__POTTERY_STILL__ = { frame, progress, pointer? }` before the page loads and scrolls the
  document to `progress × (scrollHeight − innerHeight)`. The runtime then renders once, with no frame loop, uses
  `progress` for every scroll binding and `Ctx.progress`, holds `intro` at 1, and sets `data-state="still"`.
  It then times the still in turn with the baseline pass (Budgets, Tiers): `frameMs` is the frames' mean, and
  the probe's `timing` holds the rounds.
- **A still's pointer.** Without `pointer` a still has no pointer: bindings rest, `Ctx.pointer` is (−1, −1).
  With it, the pointer is exactly where the still says, in the canvas's uv with y up (as `Ctx.pointer`):

```ts
pointer?: [u, v]                                  // the pointer has rested here for 1 s
        | { path: [u, v][]; stepMs: number }      // it has just traced this path, a point every stepMs (≤ 64 points)
```

  The runtime starts from empty state (each layer's cpu state, every history buffer) and draws one frame per
  point, `stepMs` apart, with the clock held on `frame`; the last frame is the still. `Ctx.pointer`,
  `frame.pointer` and pointer bindings take each point's value with no smoothing, so only state that an effect
  keeps itself (a trail, an eased presence, a history layer) depends on the path. `[u, v]` is a path of one
  point with a step of 1000 ms: state that eases toward the pointer has arrived. Same request, same pixels,
  however often the still is drawn. On a coarse pointer and under reduced motion the request's pointer is
  ignored, as the real one is: the still is the one without it.
- **Filmstrip**: for each story tagged `immersive`, stills at times 0, 1.2 s and 4 s and scroll progress 0,
  0.25, 0.5, 0.75 and 1, under `default`, `colorScheme:dark`, `motion:reduce` and `viewport:360 input:touch`,
  joined into `.pottery/verify/<story>/filmstrip.png`, with `filmstrip.json`:

```jsonc
{
  "story": "effects/mesh-gradient--hero",
  "frames": [
    { "condition": "default", "time": 1200, "progress": 0, "file": "filmstrip.png#3",
      "passes": 1, "tier": "T1", "renderScale": 1, "blank": false,
      "text": [{ "selector": "h1", "contrast": 7.8, "min": 4.5 }],
      "drawnText": [{ "selector": "h2", "kind": "text", "large": true, "needs": 3,
                      "contrast": { "min": 3.4, "p5": 3.9, "median": 5.2, "max": 6.1 }, "below": 0,
                      "worst": { "text": "#7ba9ff", "background": "#23355c", "x": 640, "y": 170 }, "reason": "ok" }] }
  ],
  "measured": { "msPerFrame": 13.2, "baselineMs": 2.5, "ratio": 5.3, "q1": 5, "q3": 5.9, "pairs": 100,
                "ceiling": 8, "band": "within", "declared": "T1", "tier": "T1", "compileMs": 41 }
}
```

- `measured` is the canvas that stands worst against its ceiling: its median frame and baseline pass at
  1280×720 (ms), the median of the paired ratios (`ratio`) with its quartiles and how many pairs that is, what its
  layers allow (`ceiling`; `null` with a T3 layer) and where the ratio stands against it (`band`: `within`,
  `edge` or `over`), the tier the effect declares and the tier the measurement supports (`tier`; the declared one
  unless the canvas is over; `null` when no still could be timed).
- A canvas that reads the pointer gets three more stills per row, with the pointer at (0.25, 0.5), (0.5, 0.5)
  and (0.75, 0.65) of the canvas, each reached by a 12-point stroke; `frames[].pointer` and `frames[].changed`
  record where it was and how much of the canvas differs from the still without it. `pointer-responds` warns when
  none of them differs; `pointer-gated` is an error when the stills under `motion:reduce` or
  `viewport:360 input:touch` differ. A story whose flow starts a view transition gets a last row, `transition`,
  at 25, 50 and 75 % of it, and the `view-transition` check.
- `drawnText` is text or a graphic the canvas draws in place of a DOM copy (an element with
  `data-effect-live`: `text-mask`, `svg-mask`). verify takes the letters' coverage from the DOM copy, compares
  every pixel inside a letter with the background next to it (the still as drawn, and the same still with the
  source taken out of the canvas, whichever is closer), and reports `text-in-effect`: an error when every pixel is
  under the minimum (4.5:1, or 3:1 for large text), a warning to look at the still when part of it is, when the
  effect draws a line along the outline rather than the letters (`reason: "outline"`, as `neon` does) or when the
  strokes are too thin to measure. A graphic (an `<svg>` or `<img>` source) needs 3:1 and only ever warns. The
  DOM copy itself is left out of `text-over-effect` and the DOM contrast checks, however the page hides it.
- `pottery verify --effect <name>` runs every story of one effect under the filmstrip's four conditions and
  prints, in order: compile errors at the author's line, the declared and measured tier with the ratio, the
  filmstrips' paths, then the other findings. `--format json` adds `effect` and `filmstrips[].measured` to the
  report.

- Checks (`docs/plans/…` §7): `effect-compile`, `effect-budget`, `effect-tier`, `effect-compile-time`,
  `effect-idle`, `effect-control`, `effect-frame`, `context-loss`, `effect-not-blank`, `text-over-effect`, `text-in-effect`, `pointer-responds`,
  `pointer-gated`, `view-transition`, `no-third-party`.

## Internal interfaces

The runtime is built by parts that meet only here.

**Compiler → runtime.** `runtime/compile.ts` is pure (no WebGL): it turns a layer tree into a plan.

```ts
interface LayerNode {
  id: string;
  effect: EffectDefinition;              // what defineEffect returned
  props: Record<string, unknown>;        // values or Binding objects
  common: { blend: Blend; opacity: number; visible: boolean; mask?: string; maskMode?: "alpha" | "luma" | "invert";
            transform?: { rotate?: number; scale?: number } };
  children?: LayerNode[];                // only to scope an effect to some layers
}
interface CompileEnv { coarse: boolean; floatTargets: boolean; reducedTransparency?: boolean }
interface Plan {
  key: string;                           // structure hash: the program cache key
  tier: "T0" | "T1" | "T2" | "T3";       // the highest layer tier: how the canvas renders
  cost: number;                          // T1 = 1, T2 = 3, T3 = 5, summed over each layer's budget tier (budgetWhen)
  passes: PassSpec[];                    // in draw order; the last draws to the screen
  activity?: { time: boolean; pointer: boolean; progress: boolean; reveal: boolean };
  animated: boolean;                     // false: render once, no frame loop
  warnings: EffectCompileError[];        // e.g. a color literal
}
interface PassSpec {
  id: string;
  fragment: string;                      // complete GLSL ES 3.00 source
  scale: 1 | 0.5 | 0.35;                 // of the canvas's render size
  target: "screen" | { format: "rgba16f" | "rgba8"; mipmaps: false | "linear" | "nearest" };   // "nearest": one level per read
  inputs: { sampler: string; from: string }[];   // from: a pass id, "prev:<pass id>" (history), "pre:<layer>:<texture>"
  block: { name: "U"; byteSize: number; fields: UniformField[] };  // std140 layout
  cacheable: boolean;                    // below every animated layer: render once and reuse
  edges?: true;                          // this pass, or one it reads, draws a layer with edges
}
interface UniformField {
  name: string; type: "float" | "int" | "vec2" | "vec3" | "vec4"; count?: number; offset: number;
  source: { kind: "ctx"; field: keyof CtxValues } | { kind: "prop"; layer: string; prop: string } | { kind: "extra"; layer: string; name: string }
        | { kind: "common"; layer: string; field: "opacity" | "rotate" | "scale" };   // rotate in degrees, default 0; scale default 1
}
export function planTree(layers: LayerNode[], env: CompileEnv): Plan;   // throws EffectCompileError
```

`EffectCompileError` carries `{ layer, effect, line, column, message }` with the line in the author's `glsl`.
`locateGlslErrors(log, layers)` maps a GL compile log back to the same shape. Colors reach the shaders as OKLab
`vec4`s, ramps as `(L, a, b, at)`, and color arrays always have 8 slots. A change to a compile-time prop, or a
value crossing a `recompile` threshold, needs `planTree` again; the runtime replans on every tree change and,
when the key is unchanged, only updates uniforms.

**Standard chunks.** `std/index.ts` exports `STD: Record<ChunkId, { glsl: string; deps: ChunkId[] }>`, and
`std/docs.ts`, which no product installs, `DOCS: Record<ChunkId, ChunkDoc>`. The compiler includes a chunk and its deps
once, in dependency order. `runtime/color.ts` (CPU side of the color pipeline) exports
`resolveColor(token: string, el: Element): Oklab` and `watchTheme(el, onChange)`.

**Runtime → verify.** Each mounted canvas registers on `window.__POTTERY_EFFECTS__` (created by the first one):

```ts
interface EffectsProbe {
  canvases: { id: string; state: CanvasState; tier: Tier; passes: number; cost: number; renderScale: number;
              pixels: number; contexts: number; compileMs: number; frameMs: number | null; idle: boolean;
              timing: { frame: number[]; baseline: number[]; sync: number[] } | null; // a still's timed rounds (ms)
              pointer: boolean;          // the canvas responds to the pointer
              layers: { id: string; effect: string; tier: Tier; budget: Tier; visible: boolean }[];
              warnings?: { layer: string; effect: string; line: number; column: number; message: string }[]; // costs more than its tier is meant to
              rendered?: { time: number; progress: number; count: number; reduced: boolean } | null;
              throttle?: { governor: number; budget: number };
              edges?: boolean;           // draws text, dots or lines: sharp only at the screen's own pixels
              reason: string | null;     // includes texture, forced-colors, preview and context failures
              error: { layer: string; effect: string; line: number; column: number; message: string } | null }[];
  contexts: number;                      // live WebGL contexts on the page
  loseContext(id: string): void;         // WEBGL_lose_context; the runtime restores it after 500 ms. verify loses the
                                         // canvas's own context instead and falls back to this
  restoreContext(id: string): void;      // restore it now
}
```

`frameMs` is the mean of the last 30 frames' CPU+GPU time measured with a fence, or of the timed draws of a
still. `timing` is a still's rounds: the i-th frame, baseline pass and one-pixel baseline (`sync`) were timed
together; it is null on a live canvas and before the still is timed. `idle` is true when no frame loop is scheduled. An entry's element is the one with
`data-effect-id="<id>"`.

`pointer` is true when a layer's GLSL reads `c.pointer`, a layer's cpu step has read `frame.pointer`, or a prop
is bound to the pointer. A cpu step is known only once it has run, so read it after the first frame (for a
still, once `frameMs` is set). The probe reports false on a coarse pointer and under reduced motion.
`rendered` records the last submitted draw, with time in ms before the layer offset. An absent field
means an older probe. Null means no frame. Compare each still with its requested time and progress.
The reduced layout ends at progress 1. `effect-frame` reports a missing or mismatched draw on a still.
The two throttle factors identify GPU frame pressure and the page's pixel budgets separately, each as a share of the
resolution the canvas asked for; `renderScale` is their product. Under `deviceScale:2` verify reports an
`effect-budget` warning for a canvas with `edges` whose `budget` is below 1: it is soft on every such screen, however
fast the GPU.
`layers` lists every layer depth first, with the
tier it renders as and the tier it counts as in the budget (`budget`, lower than `tier` for a configuration
in the effect's `budgetWhen`); `visible` is false for a layer that is only read as a mask or a shape. `cost`
sums the budget tiers of the layers the plan draws.

## registry-item.json

```jsonc
{
  "name": "mesh-gradient",
  "title": "Mesh gradient",
  "description": "Soft color fields drifting into each other",
  "i18n": { "ko": { "description": "부드러운 색면이 서로 흘러드는 그라디언트" } },
  "registryDependencies": ["effects"],
  "files": [
    { "path": "mesh-gradient.ts", "target": "effects/mesh-gradient.ts", "type": "registry:ui" },
    { "path": "mesh-gradient.stories.tsx", "target": "effects/mesh-gradient.stories.tsx", "type": "registry:example" }
  ],
  "meta": {
    "owner": "@design-system",
    "maturity": { "base-ui": "experimental" },
    "effect": {
      "kind": "generator",
      "tier": "T1",
      "passes": 1,
      "mood": ["calm", "premium"],
      "bindable": { "swirl": ["pointer", "scroll"] },
      "uses": ["color.oklab", "color.ramp", "noise.hash"],
      "themes": { "light": "ink" }       // only when defineEffect has themes; "budgetWhen" likewise
    }
  }
}
```

The built item is `registry:ui` with `meta.pottery.effect`. The registry index lists effects with that
metadata, so `find`, `info` and the skill's catalog read it without the sources. Effects may depend only on
`effects` and other effects; an npm dependency fails the build.

## Standard chunks

Ids are `<group>.<name>`. Each chunk is GLSL ES 3.00. Its signature, ranges, cost, example and common
mistakes are in `std/docs.ts`, which generates `std/REFERENCE.md`: beside the shaders they would be a third of the
JavaScript a page downloads for one effect. `pottery find --kind chunk "simplex noise"` searches them.

| Group | Chunks |
| --- | --- |
| `coord` | `fit`, `aspect`, `rotate2`, `polar`, `perspective` |
| `noise` | `hash` (PCG integer hash: `hash11`, `hash21`, `hash22`), `ign`, `value2`, `simplex2`, `perlin3`, `fbm` (≤ 5 octaves, rotated), `warp1`, `warp2` (T2 only), `voronoi` (3×3) |
| `pattern` | `idwPoints`, `ribbon`, `metaball`, `triWarp`, `hashCells`, `curveGlow` |
| `sdf` | `circle`, `ring`, `arc`, `box`, `roundedBox`, `capsule`, `smin`, `aastep` (fwidth), `capsuleTrail` |
| `color` | `oklab` (OKLab ↔ linear ↔ sRGB, exact curves), `ramp` (≤ 8 stops, stepped option), `cosinePalette`, `hueRotate`, `blend` (the eight modes) |
| `finish` | `tonemap` (`reinhard`, `tanh`, `aces`), `dither`, `grain`, `bayer`, `halftoneCell`, `vignette`, `edgeFade`, `applyReveal` |
| `composite` | `mipBloom`, `bicubicUp` (4-tap B-spline), `encodeHdr8` |

## Writing an effect that is not in the catalog

1. Try a combination of catalog effects first (the look table in the plan, §5.2), and look at the filmstrip.
2. Split the look into generator / warp / color mapping / mask / finish / interaction; build only the missing
   part.
3. `pottery add effect <closest> --as <new-name>`; read the technique card for that part.
4. Write it with standard chunks only.
5. `pottery verify --effect <new-name>` (for example `--effect film-grain`): compile errors at your line, the
   declared and measured tier, the filmstrip of every story. A side-by-side with a reference image is not built
   yet.
6. Over budget: fewer octaves, then fewer warp levels, then a smaller loop; then declare `T2`.
7. In `effect.md` / `effect.ko.md`: the split, the technique cards used, outside sources, when not to use it.

| Source | How it may be used |
| --- | --- |
| Inigo Quilez's articles, The Book of Shaders, papers | Read the idea, write it yourself, cite it in the spec |
| shaders.com (MIT), OGL (MIT), Paper (Apache-2.0) | May be read; structure or constants taken from them are credited in the file with their license |
| React Bits (Commons Clause), LYGIA (Prosperity), Shadertoy (CC BY-NC-SA unless marked) | Never copied. Watch the result to name the technique, then write it from the chunks |
| A reference image or URL from the person | An input to the split; compared side by side with the filmstrip |
