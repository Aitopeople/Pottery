# Standard GLSL chunks

<!-- Generated from `design-system/components/effects/std/*.ts` by `node design-system/scripts/effects-reference.mjs`. Do not edit; change the chunk's `doc` instead. -->

These chunks are all an effect's GLSL may call. Name a chunk id (`noise.fbm`) in `defineEffect`'s `uses` and the compiler includes that chunk and its dependencies once each, in dependency order. Every name a chunk declares starts with its group (`noise_fbm`; constants like `COLOR_BLEND_SCREEN`).

- **Color**: layers pass premultiplied linear RGB. Gradients mix in OKLab, light adds in linear, and the output stage encodes sRGB and dithers once. Token colors arrive as OKLab, converted on the CPU (`runtime/color.ts`).
- **Coordinates**: `c.uv` is 0–1 with y up; `c.px` is CSS px. Use `coord_aspect` when circles must stay round.
- **Hashes**: all randomness comes from integer PCG hashes. The compiler rejects `fract(sin(...))`.
- **Cost**: one call of the chunk per pixel, measured on SwiftShader (the CPU renderer verify uses) at 1280×720, as a multiple of a flat gradient with one sin measured in the same runs (4.7 ms), and in ms. 1 is the pass itself, so about free. For scale, the T1 budget is 25 ms for a whole effect on the same renderer. Real GPUs narrow the gaps, but the order mostly holds.

## Contents

| Chunk | What it is | Cost |
| --- | --- | ---: |
| [`coord.fit`](#coordfit) | Maps canvas uv to the uv of content with its own aspect ratio (an image, a field), stretched, contained or covering. | 1.2× |
| [`coord.aspect`](#coordaspect) | Centered, aspect-correct coordinates: | 1.2× |
| [`coord.rotate2`](#coordrotate2) | Rotates a 2D point about the origin, counter-clockwise (y up). | 1.2× |
| [`coord.polar`](#coordpolar) | Converts a centered point to polar (radius, angle) and back. | 1.3× |
| [`coord.perspective`](#coordperspective) | Planar perspective (a homography): | 1× |
| [`noise.hash`](#noisehash) | Integer PCG hashes: the same input always gives the same uniform random number, on every GPU, at any coordinate size. | 1.2× |
| [`noise.ign`](#noiseign) | Interleaved gradient noise: | 0.8× |
| [`noise.value2`](#noisevalue2) | 2D value noise with a quintic blend: | 2.3× |
| [`noise.simplex2`](#noisesimplex2) | 2D simplex noise: smoother and less grid-aligned than value noise, for flowing shapes and ribbons. | 2.9× |
| [`noise.perlin3`](#noiseperlin3) | 3D gradient (Perlin) noise. | 9.2× |
| [`noise.fbm`](#noisefbm) | Fractal sum of value noise: | 10.6× |
| [`noise.warp1`](#noisewarp1) | One level of domain warping, f(p + amount·q(p)): | 29.9× |
| [`noise.warp2`](#noisewarp2) | Two levels of domain warping: | 47.2× |
| [`noise.voronoi`](#noisevoronoi) | Cellular (Worley) noise over the 3×3 neighbouring cells: | 13.6× |
| [`pattern.idwPoints`](#patternidwpoints) | Inverse-distance-weighted color points: | 3.3× |
| [`pattern.ribbon`](#patternribbon) | Sine ribbons and curtains: | 1.4× |
| [`pattern.polarRays`](#patternpolarrays) | Light rays from a point: | 2.2× |
| [`pattern.metaball`](#patternmetaball) | Metaball kernels (1 − d²/r²)³: | 5.2× |
| [`pattern.triWarp`](#patterntriwarp) | Repeated trigonometric warp: | 4.6× |
| [`pattern.hashCells`](#patternhashcells) | Hashed cells over a 3×3 neighbourhood: | 11.9× |
| [`pattern.curveGlow`](#patterncurveglow) | Glowing lines from a distance: | 1.6× |
| [`sdf.circle`](#sdfcircle) | Signed distance to a circle centered at the origin. | 0.9× |
| [`sdf.ring`](#sdfring) | Signed distance to a ring (an annulus) of radius r and thickness width. | 0.9× |
| [`sdf.arc`](#sdfarc) | Signed distance to an arc with round caps: | 1.4× |
| [`sdf.box`](#sdfbox) | Exact signed distance to an axis-aligned rectangle. | 1.1× |
| [`sdf.roundedBox`](#sdfroundedbox) | Signed distance to a rectangle with rounded corners, one radius per corner in CSS order. | 1.2× |
| [`sdf.capsule`](#sdfcapsule) | Signed distance to a capsule (a thick segment with round ends); `sdf_segment` also returns where along the segment the closest point is. | 1× |
| [`sdf.smin`](#sdfsmin) | Smooth minimum: a union of two distances that melts them together over a blend width k. | 1.1× |
| [`sdf.aastep`](#sdfaastep) | Antialiased step: a one-pixel smooth edge at any scale, measured with `fwidth`. | 1.3× |
| [`sdf.capsuleTrail`](#sdfcapsuletrail) | Distance to a trail through up to 16 points (a pointer's ring buffer, newest first), tapering from the head radius to the tail radius. | 12.7× |
| [`color.oklab`](#coloroklab) | OKLab ↔ linear RGB ↔ sRGB with the exact sRGB transfer curves (not pow 2.2), plus OKLCh. | 1.9× |
| [`color.ramp`](#colorramp) | A color ramp of up to 8 stops in OKLab, smooth or stepped. | 5.5× |
| [`color.cosinePalette`](#colorcosinepalette) | A palette from four vec3: | 1.1× |
| [`color.hueRotate`](#colorhuerotate) | Rotates the hue in OKLab, keeping lightness and chroma, so a rotated color stays as light as it was. | 2× |
| [`color.blend`](#colorblend) | The eight layer blend modes in linear RGB, composited source-over. | 1.2× |
| [`finish.tonemap`](#finishtonemap) | Tone mapping: brings light that was added up past 1 back into 0–1 without clipping. | 1.1× |
| [`finish.dither`](#finishdither) | The output dither: ±0.5/255 of interleaved gradient noise, added after sRGB encoding so smooth gradients do not band in 8 bits. | 1.1× |
| [`finish.grain`](#finishgrain) | Visible film grain: a per-cell random value, applied in a roughly perceptual space so it reads evenly from shadows to highlights. | 1.4× |
| [`finish.bayer`](#finishbayer) | Ordered (Bayer) dither thresholds for 2×2, 4×4 or 8×8 matrices: | 1.9× |
| [`finish.halftoneCell`](#finishhalftonecell) | Halftone screens: a rotated grid of cells, each with its center (to sample the tone there) and a dot whose area matches a coverage. | 1.3× |
| [`finish.vignette`](#finishvignette) | An elliptical vignette that follows the canvas shape: | 1.2× |
| [`finish.edgeFade`](#finishedgefade) | Fades the effect out toward chosen edges, so a canvas blends into the page instead of ending in a hard line. | 1.1× |
| [`finish.applyReveal`](#finishapplyreveal) | Applies the intro reveal (`c.reveal`, 0→1): | 1.5× |
| [`composite.mipBloom`](#compositemipbloom) | Cheap bloom: four reads of a mipmapped field at LOD 2–5, each level weighing √2 times the one before it (0.14, 0.20, 0.28, 0.39). | 7.1× |
| [`composite.bicubicUp`](#compositebicubicup) | Smooth upsampling of a low-resolution field with a cubic B-spline in four bilinear reads: | 6.9× |
| [`composite.encodeHdr8`](#compositeencodehdr8) | Stores light above 1 in an 8-bit buffer as x/(1+x) and reads it back: | 1.1× |

## `coord`: Coordinates

### `coord.fit`

Maps canvas uv to the uv of content with its own aspect ratio (an image, a field), stretched, contained or covering.

**Declares**

```glsl
const int COORD_FIT_STRETCH = 0, COORD_FIT_CONTAIN = 1, COORD_FIT_COVER = 2
vec2 coord_fit(vec2 uv, float canvasAspect, float contentAspect, int mode)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `uv` | 0–1 | Canvas uv, usually `c.uv`. |
| `canvasAspect` | > 0 | Width / height of the canvas (`c.aspect`). |
| `contentAspect` | > 0 | Width / height of the content. |
| `mode` | 0, 1, 2 | `COORD_FIT_STRETCH`, `COORD_FIT_CONTAIN` or `COORD_FIT_COVER`. |

**Returns** (0–1 inside the content; outside it under contain): Content uv, centered. Under contain, test `all(greaterThanEqual(q, vec2(0))) && all(lessThanEqual(q, vec2(1)))` before sampling.

**Cost**: 1.2× (5.7 ms). A division and a multiply-add.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 q = coord_fit(c.uv, c.aspect, 1.0, COORD_FIT_COVER);
  vec2 g = step(0.5, fract(q * 8.0));
  return vec4(vec3(abs(g.x - g.y)), 1.0);
}
```

**Common mistakes**

- Swapping the two aspects: the content then shrinks when it should grow.
- Sampling outside 0–1 under contain and getting smeared edge texels.

### `coord.aspect`

Centered, aspect-correct coordinates: the short side of the canvas spans −0.5 to 0.5 and one unit is the same length on both axes.

**Declares**

```glsl
vec2 coord_aspect(vec2 uv, float aspect)
vec2 coord_aspectInverse(vec2 p, float aspect)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `uv` | 0–1 | Canvas uv. |
| `aspect` | > 0 | `c.aspect`. |

**Returns** (short side −0.5…0.5, long side wider): A point where `length(p) = 0.5` touches the short edges.

**Cost**: 1.2× (5.5 ms). A multiply-add.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float d = length(p);
  return vec4(vec3(1.0 - smoothstep(0.4, 0.42, d)), 1.0);
}
```

**Common mistakes**

- Using `c.uv - 0.5` for circles: they turn into ellipses on any non-square canvas.
- Mixing `p` with `c.uv` in one formula: they are different units.

### `coord.rotate2`

Rotates a 2D point about the origin, counter-clockwise (y up).

**Declares**

```glsl
mat2 coord_rot(float a)
vec2 coord_rotate2(vec2 p, float a)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | A point, usually centered (`coord_aspect`). |
| `a` | radians | Angle; positive turns counter-clockwise. |

**Returns** (same length as p): The rotated point.

**Cost**: 1.2× (5.5 ms). One sin and one cos.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_rotate2(coord_aspect(c.uv, c.aspect), c.time * 0.3);
  return vec4(vec3(step(0.0, p.x) * step(0.0, p.y)), 1.0);
}
```

**Common mistakes**

- Rotating `c.uv` directly: it turns about the bottom-left corner, not the center.
- Building `coord_rot` inside a loop with a constant angle: hoist it out.

### `coord.polar`

Converts a centered point to polar (radius, angle) and back.

**Declares**

```glsl
vec2 coord_polar(vec2 p)
vec2 coord_cartesian(vec2 ra)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | A centered point. |

**Returns** (x ≥ 0; y in −π…π): Radius and angle. The angle jumps from π to −π on the negative x axis.

**Cost**: 1.3× (6.1 ms). One length and one atan.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 ra = coord_polar(coord_aspect(c.uv, c.aspect));
  float spokes = 0.5 + 0.5 * cos(ra.y * 12.0);
  return vec4(vec3(spokes * (1.0 - smoothstep(0.0, 0.5, ra.x))), 1.0);
}
```

**Common mistakes**

- Multiplying the angle by a non-integer: the pattern gets a seam on the negative x axis.
- Feeding the angle to a noise function: the seam shows up as a hard line; use `cos`/`sin` of the angle instead.

### `coord.perspective`

Planar perspective (a homography): treats the screen point as a ray and returns where it meets a plane tilted away from the viewer, for floors, receding grids and 3D-looking waves.

**Declares**

```glsl
vec3 coord_perspective(vec2 p, float tilt, float focal)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | centered | A centered point (`coord_aspect`); the horizon is above the center. |
| `tilt` | 0–1.5 rad | 0 faces the viewer; larger tilts lean the plane back. |
| `focal` | 0.5–3 | Distance to the screen in the units of `p`; smaller is a wider lens. |

**Returns** (xy any; z > 0 in front, −1 above the horizon): Plane coordinates and the depth factor (1 at the center, growing toward the horizon). Fade by depth to hide the far aliasing.

**Cost**: 1× (4.8 ms). One sin, one cos, one division.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 q = coord_perspective(coord_aspect(c.uv, c.aspect), 1.1, 1.2);
  if (q.z <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  vec2 g = abs(fract(q.xy * 4.0 + vec2(0.0, c.time)) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.06 * q.z, min(g.x, g.y));
  return vec4(vec3(line / q.z), 1.0);
}
```

**Common mistakes**

- Ignoring `z <= 0`: the sky shows a mirrored, inverted copy of the plane.
- Drawing fine lines without fading by depth: they shimmer near the horizon.

## `noise`: Hashes and noise

### `noise.hash`

Integer PCG hashes: the same input always gives the same uniform random number, on every GPU, at any coordinate size. The base of every other noise.

**Declares**

```glsl
float noise_hash11(int p) / (float p)
float noise_hash21(ivec2 p) / (vec2 p)
vec2 noise_hash22(ivec2 p) / (vec2 p)
vec3 noise_hash33(ivec3 p)
uint noise_pcg(uint v); uvec2 noise_pcg2d(uvec2 v); uvec3 noise_pcg3d(uvec3 v)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | Integer overloads hash a lattice cell: pass `ivec2(floor(x))`. Float overloads hash the exact bits, so 0.5 and 0.50001 are unrelated: use them for seeds and ids, not for continuous coordinates. |

**Returns** ([0, 1)): Uniform random numbers, 24 bits each.

**Cost**: 1.2× (5.8 ms). 4–8 integer multiply-adds and shifts.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  ivec2 cell = ivec2(floor(c.px / 8.0));
  vec2 h = noise_hash22(cell + ivec2(int(c.seed)));
  return vec4(h, noise_hash11(int(c.seed)), 1.0);
}
```

**Common mistakes**

- Writing `fract(sin(dot(p, k)) * 43758.5)` instead: the compiler rejects it, and it bands on mobile GPUs.
- Hashing a continuous float (`noise_hash21(c.uv)`): every pixel gets unrelated noise that flickers with the canvas size. Hash `floor` of the coordinate.
- Forgetting the seed: two canvases of the same effect then look identical. Add `int(c.seed)` to the cell.

**Source**: PCG hash after Jarzynski & Olano, JCGT 9(3) 2020 (pcg, pcg2d, pcg3d); constants from M. O'Neill's PCG, Apache-2.0.

### `noise.ign`

Interleaved gradient noise: a per-pixel threshold with no visible clumps, for dither and for jittering sample positions.

**Declares**

```glsl
float noise_ign(vec2 px)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `px` | pixels | Device pixel coordinates: `gl_FragCoord.xy`. |

**Returns** ([0, 1)): A threshold that differs between neighbouring pixels.

**Cost**: 0.8× (3.6 ms). One dot and two fract.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  float t = noise_ign(gl_FragCoord.xy);
  return vec4(vec3(step(t, c.uv.x)), 1.0);
}
```

**Common mistakes**

- Passing uv or CSS px: the pattern then scales with the canvas and stops being per pixel.
- Using it as a texture: it is a regular pattern meant to be quantized away, not a look.

**Source**: Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014 (the published constants).

### `noise.value2`

2D value noise with a quintic blend: the cheapest smooth noise, and what `noise_fbm` sums.

**Declares**

```glsl
float noise_value2(vec2 p)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | Noise space: one unit is one lattice cell. `c.px / 80.0` gives 80 px features. |

**Returns** (0–1): Smooth noise, mean 0.5.

**Cost**: 2.3× (11 ms). 4 hashes and a quintic blend.

**Depends on**: [`noise.hash`](#noisehash)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  float n = noise_value2(coord_aspect(c.uv, c.aspect) * 6.0 + vec2(c.time * 0.2, c.seed));
  return vec4(vec3(n), 1.0);
}
```

**Common mistakes**

- Expecting −1…1: value noise is 0–1. Center it with `n * 2.0 - 1.0` before using it as an offset.
- Feeding `c.uv` without a scale: the whole canvas is less than one cell and looks flat.

**Source**: Value noise (random values on an integer lattice, interpolated) with the quintic fade of Ken Perlin, "Improving Noise", SIGGRAPH 2002; the construction is the textbook one, as in The Book of Shaders, ch. 11.

### `noise.simplex2`

2D simplex noise: smoother and less grid-aligned than value noise, for flowing shapes and ribbons.

**Declares**

```glsl
float noise_simplex2(vec2 p)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | Noise space; features are about one unit across. |

**Returns** (−1…1): Signed noise, mean 0.

**Cost**: 2.9× (13.7 ms). 3 hashes, 3 corner falloffs.

**Depends on**: [`noise.hash`](#noisehash)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  float n = noise_simplex2(coord_aspect(c.uv, c.aspect) * 4.0 + vec2(0.0, c.time * 0.3));
  return vec4(vec3(n * 0.5 + 0.5), 1.0);
}
```

**Common mistakes**

- Using it as 0–1: half the values are negative. Remap with `n * 0.5 + 0.5` for a color.
- Animating by adding time to both axes: the field slides diagonally. Offset one axis, or use `noise_perlin3` with time as z.

**Source**: Simplex lattice after Ken Perlin (2001) as explained in Stefan Gustavson, "Simplex noise demystified" (2005); written for Pottery with PCG gradients, no permutation table.

### `noise.perlin3`

3D gradient (Perlin) noise. Use the third axis for time, so a 2D field evolves in place instead of sliding.

**Declares**

```glsl
float noise_perlin3(vec3 p)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | Noise space; `vec3(xy * scale, time * speed)`. |

**Returns** (about −1…1): Signed noise, mean 0; values beyond ±0.9 are rare.

**Cost**: 9.2× (42.8 ms). 8 hashes and a trilinear quintic blend.

**Depends on**: [`noise.hash`](#noisehash)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect) * 5.0;
  float n = noise_perlin3(vec3(p, c.time * 0.25 + c.seed));
  return vec4(vec3(n * 0.5 + 0.5), 1.0);
}
```

**Common mistakes**

- Sampling at integer z every frame: the noise is 0 on every lattice point, so whole frames go flat. Offset z by a fraction.
- Reaching for it in 2D: `noise_simplex2` is cheaper when nothing evolves in place.

**Source**: Gradient noise after Ken Perlin, "Improving Noise" (SIGGRAPH 2002): quintic fade and the 12 cube-edge gradients; written for Pottery with PCG hashing.

### `noise.fbm`

Fractal sum of value noise: each octave doubles the frequency, scales the amplitude by `gain` and rotates the domain, so no grid lines line up. Clouds, smoke, terrain.

**Declares**

```glsl
float noise_fbm(vec2 p, int octaves)
float noise_fbm(vec2 p, int octaves, float gain)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | Noise space of the first octave. |
| `octaves` | 1–5 | Octave count; the loop is bounded at 5. Budget: 5, or 3 on a coarse pointer. |
| `gain` | 0.3–0.7 | Amplitude kept per octave; 0.5 by default. Higher is rougher. |

**Returns** (0–1): Normalized by the amplitude sum, mean 0.5, mostly 0.2–0.8.

**Cost**: 10.6× (49.4 ms). `octaves` value-noise calls.

**Depends on**: [`noise.value2`](#noisevalue2)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect) * 3.0;
  float n = noise_fbm(p + vec2(c.time * 0.1, c.seed), 5);
  return vec4(vec3(n), 1.0);
}
```

**Common mistakes**

- Asking for more than 5 octaves: the loop stops at 5, and details smaller than a pixel only add shimmer.
- Expecting full 0–1 contrast: the sum clusters near 0.5. Stretch it with `smoothstep(0.3, 0.7, n)`.
- Calling it more than three times per pixel at full resolution: that is a domain warp; use `noise_warp1`, or `noise_warp2` in a T2 field.

**Source**: fBM with per-octave rotation and detuned lacunarity after Inigo Quilez, "fBM" (iquilezles.org/articles/fbm); the rotation is a 3-4-5 triangle.

### `noise.warp1`

One level of domain warping, f(p + amount·q(p)): fbm pushed around by two more fbm fields. Marbled, liquid shapes; 3 fbm calls.

**Declares**

```glsl
float noise_warp1(vec2 p, float amount, int octaves)
float noise_warp1(vec2 p, float amount, int octaves, out vec2 q)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | Noise space. |
| `amount` | 0–4 | How far the field is pushed, in noise units; 1–2 reads as liquid. |
| `octaves` | 1–5 | Octaves of each fbm call (3 calls). |
| `q` | −1…1 | Out: the warp vector, free to reuse for color. |

**Returns** (0–1): The warped fbm.

**Cost**: 29.9× (139.8 ms). 3 fbm calls (15 value-noise calls at 5 octaves).

**Depends on**: [`noise.fbm`](#noisefbm)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 q;
  float n = noise_warp1(coord_aspect(c.uv, c.aspect) * 2.5 + vec2(c.time * 0.05, c.seed), 1.5, 4, q);
  return vec4(n, n * 0.6 + 0.2 * q.x, 0.5 + 0.3 * q.y, 1.0);
}
```

**Common mistakes**

- Nesting two `noise_warp1` calls to get more swirl: that is `noise_warp2`, and it is T2 only.
- Computing extra fbm for color: reuse `q` instead, it costs nothing.

**Source**: Domain warping after Inigo Quilez, "Domain Warping" (iquilezles.org/articles/warp), including the offset (5.2, 1.3).

### `noise.warp2`

Two levels of domain warping: the deep, folded look of ink in water. 5 fbm calls, so only in a T2 field rendered at 0.5×.

**Declares**

```glsl
float noise_warp2(vec2 p, float amount, int octaves)
float noise_warp2(vec2 p, float amount, int octaves, out vec2 q, out vec2 r)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | Noise space. |
| `amount` | 0–4 | Push distance at both levels. |
| `octaves` | 1–5 | Octaves of each of the 5 fbm calls; 3–4 is plenty in a low-resolution field. |
| `q, r` | −1…1 | Out: the two warp vectors, for color. |

**Returns** (0–1): The twice-warped fbm.

**Cost**: 47.2× (220.4 ms). 5 fbm calls (25 value-noise calls at 5 octaves).

**Tier**: T2 only: call it in the low-resolution field of an effect declared T2, never at full resolution.

**Depends on**: [`noise.fbm`](#noisefbm)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 q, r;
  float n = noise_warp2(coord_aspect(c.uv, c.aspect) * 2.0 + vec2(c.time * 0.04, c.seed), 2.0, 4, q, r);
  return vec4(n, 0.5 + 0.4 * r.x, 0.5 + 0.4 * length(q) - 0.2, 1.0);
}
```

**Common mistakes**

- Using it in a T1 effect at full resolution: on SwiftShader it alone takes several times the T1 budget (see Cost). Declare the effect T2.
- Adding grain or fine detail inside the field: it is upscaled and blurs. Put grain in a full-resolution pointwise layer above.

**Source**: Two-level domain warping after Inigo Quilez, "Domain Warping" (iquilezles.org/articles/warp), including the offsets.

### `noise.voronoi`

Cellular (Worley) noise over the 3×3 neighbouring cells: distance to the nearest and second-nearest point and the nearest cell's id. Cells, caustics, cracked glass.

**Declares**

```glsl
vec3 noise_voronoi(vec2 p, float jitter, float phase)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | Noise space; one cell per unit. |
| `jitter` | 0–1 | 0 is a square grid, 1 fully irregular. |
| `phase` | any | Animates the points around their cells; pass time. |

**Returns** (x 0–0.9, y ≥ x, z 0–1): x: distance to the nearest point (F1); y: to the second (F2, approximate at the edges of the 3×3 window); z: a random id of the nearest cell. `y - x` draws the cell borders.

**Cost**: 13.6× (63.6 ms). 9 hashes and 9 sin pairs.

**Depends on**: [`noise.hash`](#noisehash)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 v = noise_voronoi(coord_aspect(c.uv, c.aspect) * 6.0, 1.0, c.time * 0.5);
  float edge = smoothstep(0.0, 0.08, v.y - v.x);
  return vec4(vec3(v.z * edge), 1.0);
}
```

**Common mistakes**

- Treating F2 as exact: with jitter 1 the true second point can lie outside the window; fine for borders, not for measuring.
- Drawing borders with `step` on `y - x`: they alias. Use `smoothstep` with a width, or `sdf_aastep`.

**Source**: Cellular noise after Steven Worley, "A Cellular Texture Basis Function" (SIGGRAPH 1996).

## `pattern`: Pattern generators

### `pattern.idwPoints`

Inverse-distance-weighted color points: every pixel is a weighted average of up to 8 colors, heavier the closer their point. The core of a mesh gradient. The effect loops over its points and adds `pattern_idwPoint` for each; `pattern_idwBlend` divides the sum.

**Declares**

```glsl
vec4 pattern_idwPoint(vec2 p, vec2 point, vec3 value, float power)
vec3 pattern_idwBlend(vec4 sum)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | The pixel, in the same space as the points (usually `coord_aspect`). |
| `point` | any | One point's position; usually moved on the CPU (`cpu` step) once per frame and read from a uniform array. |
| `value` | OKLab | That point's color, in OKLab so the blends stay vivid; convert the result with `color_oklabToLinear`. |
| `power` | 1–6 | Falloff; 2 is soft, 3.5 is the usual mesh look, 6 nearly hard cells. |
| `sum` | xyz weighted values, w weights | The `pattern_idwPoint` results of every point, added up. |

**Returns** (within the values): `pattern_idwPoint`: (weight × value, weight) for one point. `pattern_idwBlend`: the weighted average, in the space of the values.

**Cost**: 3.3× (15.5 ms). Per point: one pow and one division. One division to blend.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 2.399 + c.time * 0.2;
    vec2 point = 0.35 * vec2(cos(a), sin(a * 1.3));
    vec3 color = vec3(0.7, 0.15 * cos(float(i) * 1.7), 0.15 * sin(float(i) * 1.7));
    sum += pattern_idwPoint(p, point, color, 3.5);
  }
  return vec4(color_oklabToLinear(pattern_idwBlend(sum)), 1.0);
}
```

**Common mistakes**

- Averaging sRGB or linear colors: the midpoints turn grey or muddy. Average OKLab.
- Moving the points in the shader with noise: that is per-pixel work for a per-frame value. Move them in `cpu`.
- Copying the points or colors into local arrays, or passing an array to a helper function: GLSL copies an array argument at every call, per pixel (measured on SwiftShader with four points: 17× the baseline instead of 9× for the same picture). Index the uniform arrays inside the loop.

### `pattern.ribbon`

Sine ribbons and curtains: a soft band along y = y0 + amp·sin(freq·x + phase), or a curtain that hangs from that hem and fades upward. Auroras, waves, flowing lines.

**Declares**

```glsl
float pattern_ribbon(vec2 p, float y0, float amp, float freq, float phase, float width)
float pattern_curtain(vec2 p, float y0, float amp, float freq, float phase, float height)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | The point; warp `p.x` with noise first for an irregular hem. |
| `y0, amp` | units of p | Center line and wave height. |
| `freq, phase` | radians per unit, radians | Wave frequency and offset; animate `phase`. |
| `width` | > 0 | Half-width of the ribbon's falloff. |
| `height` | > 0 | How far the curtain reaches above its hem. |

**Returns** (0–1): Coverage; brightest on the line (ribbon) or just above the hem (curtain).

**Cost**: 1.4× (6.5 ms). One sin, one cos, one inversesqrt.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float wobble = 0.15 * noise_simplex2(vec2(p.x * 1.5, c.time * 0.2));
  float body = pattern_curtain(vec2(p.x + wobble, p.y), -0.15, 0.08, 4.0, c.time, 0.5);
  float line = pattern_ribbon(p, 0.2, 0.05, 6.0, -c.time * 1.3, 0.03);
  return vec4(vec3(0.1, 0.8, 0.5) * body + vec3(0.6, 0.4, 1.0) * line, 1.0);
}
```

**Common mistakes**

- Measuring the vertical distance only: the ribbon gets thin on steep slopes. This chunk divides by the slope already; do not undo it.
- Stacking more than 4 ribbons per layer: each is a sin and a cos per pixel; use a loop bounded at 8 and keep the count low.

### `pattern.polarRays`

Light rays from a point: two angular waves beat against each other so the rays look uneven. Multiply by a radial falloff for god rays.

**Declares**

```glsl
float pattern_polarRays(vec2 p, vec2 origin, float count, float sharpness, float phase)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p, origin` | any | The point and the light's position, in one space. |
| `count` | 2–40 | Rays around the circle; rounded down so there is no seam. |
| `sharpness` | 1–16 | Higher makes thinner rays. |
| `phase` | radians | Turns the rays; animate slowly. |

**Returns** (0–1): Ray intensity by angle only.

**Cost**: 2.2× (10.4 ms). One atan, two cos, one pow.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec2 o = vec2(0.0, 0.6);
  float rays = pattern_polarRays(p, o, 14.0, 4.0, c.time * 0.3);
  float fall = exp(-2.5 * length(p - o));
  return vec4(vec3(1.0, 0.9, 0.7) * rays * fall, 1.0);
}
```

**Common mistakes**

- Leaving out the radial falloff: rays then reach the corners at full strength and look like a pinwheel.
- Adding rays with alpha-over: light adds. Use `blend="add"` or `screen`, in linear RGB.

### `pattern.metaball`

Metaball kernels (1 − d²/r²)³: sum them and threshold the sum, and nearby blobs melt into each other.

**Declares**

```glsl
float pattern_metaball(vec2 p, vec2 center, float radius)
float pattern_metaballs(vec2 p, vec3 balls[8], int count)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `center, radius` | units of p; radius > 0 | One ball; the kernel is 0 beyond the radius. |
| `balls` | xy center, z radius | Up to 8 balls, usually moved in `cpu`. |
| `count` | 1–8 | Balls in use. |

**Returns** (≥ 0): The field; one ball alone is 1 at its center. Threshold around 0.3–0.5.

**Cost**: 5.2× (24.4 ms). A dot and a cube per ball.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec3 balls[8];
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 1.7 + c.time * (0.3 + 0.05 * float(i));
    balls[i] = vec3(0.3 * cos(a), 0.25 * sin(a * 1.4), 0.18);
  }
  float f = pattern_metaballs(p, balls, 6);
  float inside = sdf_aastep(0.4, f);
  return vec4(vec3(inside), 1.0);
}
```

**Common mistakes**

- Thresholding with `step`: the outline aliases. Use `sdf_aastep(threshold, field)`.
- Treating the field as a distance: it is not one; strokes of constant width need a real SDF and `sdf_smin`.

### `pattern.triWarp`

Repeated trigonometric warp: each step bends x by a sine of y and y by a cosine of x, at rising frequency. Silk, liquid chrome, folded fabric.

**Declares**

```glsl
vec2 pattern_triWarp(vec2 p, int detail, float t)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | about −3…3 | The point; scale sets the fold size. |
| `detail` | 1–8 | Warp steps; 4–6 is silk. The loop is bounded at 8. |
| `t` | any | Time. |

**Returns** (near p): The warped point; feed it to a sine, a ramp or a palette.

**Cost**: 4.6× (21.6 ms). `detail` × (one sin, one cos).

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 q = pattern_triWarp(coord_aspect(c.uv, c.aspect) * 3.0, 6, c.time * 0.4);
  float v = 0.5 + 0.5 * sin(q.x + q.y);
  return vec4(color_cosinePalette(v, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.1, 0.2)), 1.0);
}
```

**Common mistakes**

- Using it at a large scale (p beyond ±10): the high steps alias into noise. Lower `detail` instead.
- Expecting the same look at another `detail`: each step changes the shape, not only the fineness.

### `pattern.hashCells`

Hashed cells over a 3×3 neighbourhood: a random point in some cells, each with its own size and twinkle. Star fields, sparkles, dust; layer two scales for parallax.

**Declares**

```glsl
vec2 pattern_hashCells(vec2 p, float density, float size, float phase)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | Cell space; one unit per cell. |
| `density` | 0–1 | Share of cells that hold a point. |
| `size` | 0.02–0.4 | Point radius in cells; points never get smaller than a pixel. |
| `phase` | any | Twinkle; pass time. |

**Returns** (x 0–1, y 0–1): x: brightness of the brightest point here; y: its random id, for tinting.

**Cost**: 11.9× (55.7 ms). 9 hashes, 9 lengths, 9 sin.

**Depends on**: [`noise.hash`](#noisehash)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec2 far = pattern_hashCells(p * 40.0 + vec2(c.time * 0.5, 0.0), 0.35, 0.12, c.time * 2.0);
  vec2 near = pattern_hashCells(p * 14.0 + vec2(c.time * 1.5, 0.0), 0.2, 0.08, c.time * 3.0);
  float light = far.x * 0.6 + near.x;
  return vec4(vec3(light) * mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.9, 0.8), near.y), 1.0);
}
```

**Common mistakes**

- Calling it inside a non-uniform branch: it uses `fwidth`, which is undefined there. Call it unconditionally and use the result in the branch.
- Using a size above 0.5: points are cut by the 3×3 window and show square edges.

### `pattern.curveGlow`

Glowing lines from a distance: an antialiased core of `width` plus a 1/d halo. `pattern_sineDist` gives the distance to a sine curve; any SDF works too. Neon lines, threads.

**Declares**

```glsl
float pattern_sineDist(vec2 p, float amp, float freq, float phase)
float pattern_curveGlow(float d, float width, float glow)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `d` | signed distance | Distance to the curve, in any units. |
| `width` | > 0, units of d | Core thickness. |
| `glow` | 0–2 | Halo strength; 0 is a plain line. |

**Returns** (0 … 1 + glow): Light, above 1 near the core: add it in linear and tonemap.

**Cost**: 1.6× (7.4 ms). One fwidth, one smoothstep, one division.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec3 light = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    float d = pattern_sineDist(p - vec2(0.0, 0.08 * k - 0.12), 0.1, 5.0 + k, c.time + k);
    light += pattern_curveGlow(d, 0.006, 0.3) * vec3(0.3 + 0.2 * k, 0.5, 1.0 - 0.2 * k);
  }
  return vec4(finish_reinhard(light), 1.0);
}
```

**Common mistakes**

- Drawing dozens of curves per pixel: the cost is curves × pixels. Keep it to 8 or fewer, or render them in a T2 field.
- Clamping the result to 1 before adding: the halo then cannot build up where lines cross.

## `sdf`: Signed distances and antialiasing

### `sdf.circle`

Signed distance to a circle centered at the origin.

**Declares**

```glsl
float sdf_circle(vec2 p, float r)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | The point relative to the center (`p - center`). |
| `r` | ≥ 0 | Radius, in the units of p. |

**Returns** (≥ −r): Negative inside, 0 on the edge.

**Cost**: 0.9× (4.3 ms). One length.

**Depends on**: nothing

**Example** (`shape`)

```glsl
float effect(Ctx c) {
  return sdf_circle(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y));
}
```

**Common mistakes**

- Using uv for a shape layer: shape layers return distance in CSS px, so build `p` from `c.px` and `c.res`.
- Scaling p to stretch the circle: the result is no longer a distance; edges blur unevenly.

### `sdf.ring`

Signed distance to a ring (an annulus) of radius r and thickness width.

**Declares**

```glsl
float sdf_ring(vec2 p, float r, float width)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | The point relative to the center. |
| `r` | ≥ 0 | Radius of the ring's middle line. |
| `width` | ≥ 0 | Thickness. |

**Returns** (≥ −width/2): Negative inside the band.

**Cost**: 0.9× (4.3 ms). One length, one abs.

**Depends on**: nothing

**Example** (`shape`)

```glsl
float effect(Ctx c) {
  return sdf_ring(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y), 12.0);
}
```

**Common mistakes**

- Building a ring as `max(circle(r1), -circle(r0))`: that is not an exact distance outside; use this.
- Expecting `width` to be the half-width: it is the full thickness.

### `sdf.arc`

Signed distance to an arc with round caps: progress rings, gauges, partial outlines.

**Declares**

```glsl
float sdf_arc(vec2 p, float r, float width, float dir, float aperture)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | The point relative to the center. |
| `r, width` | ≥ 0 | Radius of the middle line and thickness. |
| `dir` | radians | Direction of the arc's middle, counter-clockwise from +x. |
| `aperture` | 0–π | Half the arc's angle: π is a full ring. |

**Returns** (≥ −width/2): Negative inside the stroke.

**Cost**: 1.4× (6.7 ms). One rotation, one sin/cos pair, one length.

**Depends on**: [`coord.rotate2`](#coordrotate2)

**Example** (`shape`)

```glsl
float effect(Ctx c) {
  float t = fract(c.time * 0.2);
  return sdf_arc(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y), 10.0, 1.5708 - 3.14159 * t, 3.14159 * t);
}
```

**Common mistakes**

- Passing the full angle as `aperture`: the arc comes out twice as long.
- Drawing a progress ring that starts at 12 o'clock with `dir = π/2`: the middle sits there, so it grows both ways. Set `dir = π/2 − aperture`.

### `sdf.box`

Exact signed distance to an axis-aligned rectangle.

**Declares**

```glsl
float sdf_box(vec2 p, vec2 halfSize)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | The point relative to the center. |
| `halfSize` | ≥ 0 | Half the width and height. |

**Returns** (≥ −min(halfSize)): Negative inside; exact outside, including near corners.

**Cost**: 1.1× (4.9 ms). One length, a few max/min.

**Depends on**: nothing

**Example** (`shape`)

```glsl
float effect(Ctx c) {
  return sdf_box(c.px - 0.5 * c.res, vec2(0.3, 0.2) * c.res);
}
```

**Common mistakes**

- Passing the full size: the box comes out twice as big.
- Rotating the box by rotating `halfSize`: rotate `p` instead (`coord_rotate2(p, -angle)`).

### `sdf.roundedBox`

Signed distance to a rectangle with rounded corners, one radius per corner in CSS order. Matches an element's `border-radius` when built from `c.px`.

**Declares**

```glsl
float sdf_roundedBox(vec2 p, vec2 halfSize, vec4 radii)
float sdf_roundedBox(vec2 p, vec2 halfSize, float radius)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `p` | any | The point relative to the center, y up. |
| `halfSize` | ≥ 0 | Half the width and height. |
| `radii` | 0 … min(halfSize) | Top-left, top-right, bottom-right, bottom-left, like CSS; clamped to the box. |

**Returns** (≥ −min(halfSize)): Negative inside.

**Cost**: 1.2× (5.4 ms). Two selects, one length.

**Depends on**: nothing

**Example** (`shape`)

```glsl
float effect(Ctx c) {
  return sdf_roundedBox(c.px - 0.5 * c.res, 0.5 * c.res - 24.0, vec4(32.0, 32.0, 8.0, 8.0));
}
```

**Common mistakes**

- Using IQ's corner order: his radii go x = top-right, y = bottom-right, z = top-left, w = bottom-left. Pottery uses CSS order.
- Forgetting that `c.px` has y up: top and bottom radii swap if you flip y yourself.

### `sdf.capsule`

Signed distance to a capsule (a thick segment with round ends); `sdf_segment` also returns where along the segment the closest point is.

**Declares**

```glsl
float sdf_capsule(vec2 p, vec2 a, vec2 b, float r)
vec2 sdf_segment(vec2 p, vec2 a, vec2 b)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `a, b` | any | End points; equal points make a circle. |
| `r` | ≥ 0 | Radius (half the thickness). |

**Returns** (capsule ≥ −r; segment: x ≥ 0, y 0–1): Capsule: negative inside. Segment: (distance, position from a = 0 to b = 1).

**Cost**: 1× (4.9 ms). Two dots, one length.

**Depends on**: nothing

**Example** (`shape`)

```glsl
float effect(Ctx c) {
  vec2 a = c.res * vec2(0.25, 0.4);
  vec2 b = c.res * vec2(0.75, 0.6);
  return sdf_capsule(c.px, a, b, 18.0);
}
```

**Common mistakes**

- Drawing a polyline as many capsules with `+`: union is `min`, not a sum.
- Tapering by lerping `r` outside: use `sdf_segment(...).y` to pick the radius along the segment.

### `sdf.smin`

Smooth minimum: a union of two distances that melts them together over a blend width k. `sdf_smin2` also returns how much of b to mix into a's color.

**Declares**

```glsl
float sdf_smin(float a, float b, float k)
vec2 sdf_smin2(float a, float b, float k)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `a, b` | distances | Two signed distances in the same units. |
| `k` | ≥ 0, units of a and b | How far the join is rounded: the union grows by k where the two distances are equal, and they blend wherever they differ by less than 4k. 0 is a plain `min`. |

**Returns** (≤ min(a, b)): smin: the blended distance. smin2.y: 0 = a's color, 1 = b's.

**Cost**: 1.1× (4.9 ms). A few multiply-adds.

**Depends on**: nothing

**Example** (`shape`)

```glsl
float effect(Ctx c) {
  vec2 p = c.px - 0.5 * c.res;
  float r = 0.15 * min(c.res.x, c.res.y);
  float a = sdf_circle(p - vec2(-0.6 * r + 0.5 * r * sin(c.time), 0.0), r);
  float b = sdf_circle(p - vec2(0.6 * r, 0.0), r);
  return sdf_smin(a, b, 0.4 * r);
}
```

**Common mistakes**

- Expecting order not to matter with three or more shapes: quadratic smin is not associative; blend in a fixed order.
- Giving k in a different unit from the distances (uv vs px): the blend disappears or swallows everything.

**Source**: Quadratic smooth minimum with k normalized to the blend width, after Inigo Quilez, "smooth minimum" (iquilezles.org/articles/smin).

### `sdf.aastep`

Antialiased step: a one-pixel smooth edge at any scale, measured with `fwidth`. `sdf_fill`/`sdf_stroke` turn a distance into coverage; `sdf_fillPx` does it without derivatives when the distance is already in pixels.

**Declares**

```glsl
float sdf_aastep(float edge, float x)
float sdf_fill(float d)
float sdf_stroke(float d, float width)
float sdf_fillPx(float dpx)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `edge, x` | any | Threshold and value: any smooth field (a distance, a noise, a metaball sum). |
| `d` | signed distance | Negative inside. |
| `dpx` | device px | A distance already in device pixels. |

**Returns** (0–1): Coverage: 0 below the edge, 1 above (fill: 1 inside).

**Cost**: 1.3× (6 ms). One fwidth, one smoothstep.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  float d = sdf_circle(coord_aspect(c.uv, c.aspect), 0.35);
  float ring = sdf_stroke(d, 0.02);
  return vec4(vec3(0.15) + vec3(0.6, 0.7, 1.0) * sdf_fill(d) * 0.4 + vec3(ring), 1.0);
}
```

**Common mistakes**

- Calling it inside an `if` that differs between neighbouring pixels: `fwidth` is undefined there and the edge breaks into blocks. Compute it first, branch after.
- Using `step`: hard edges alias, and MSAA is off on effect canvases.
- Writing `smoothstep(b, a, x)` with b > a to invert: GLSL leaves that undefined. Use `1.0 - smoothstep(a, b, x)`.

### `sdf.capsuleTrail`

Distance to a trail through up to 16 points (a pointer's ring buffer, newest first), tapering from the head radius to the tail radius.

**Declares**

```glsl
float sdf_capsuleTrail(vec2 p, vec2 points[16], int count, float headRadius, float tailRadius)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `points` | any | Newest first. The runtime's pointer trail fills them. |
| `count` | 1–16 | Points in use; 1 draws a circle. |
| `headRadius, tailRadius` | ≥ 0 | Radius at the newest and the oldest point. |

**Returns** (signed distance): Negative inside the trail; 1e9 when count is 0.

**Cost**: 12.7× (59.4 ms). `count − 1` segment distances (up to 15).

**Depends on**: [`sdf.capsule`](#sdfcapsule)

**Example** (`shape`)

```glsl
float effect(Ctx c) {
  vec2 pts[16];
  for (int i = 0; i < 16; i++) {
    float t = c.time - float(i) * 0.05;
    pts[i] = 0.5 * c.res + 0.3 * c.res * vec2(cos(t * 1.3), sin(t * 2.1));
  }
  return sdf_capsuleTrail(c.px, pts, 16, 24.0, 2.0);
}
```

**Common mistakes**

- Storing the oldest point first: the trail then tapers the wrong way.
- Recording a point every frame: at 60 fps 16 points cover a quarter second. Record by distance moved.

## `color`: Color

### `color.oklab`

OKLab ↔ linear RGB ↔ sRGB with the exact sRGB transfer curves (not pow 2.2), plus OKLCh. Mix gradients in OKLab, add light in linear, encode sRGB last.

**Declares**

```glsl
float|vec3 color_srgbToLinear(c); float|vec3 color_linearToSrgb(c)
vec3 color_linearToOklab(vec3 rgb); vec3 color_oklabToLinear(vec3 lab)
vec3 color_srgbToOklab(vec3 srgb); vec3 color_oklabToSrgb(vec3 lab)
vec3 color_oklabToOklch(vec3 lab); vec3 color_oklchToOklab(vec3 lch)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `rgb / srgb` | 0–1 (linear may exceed 1) | Linear values may be HDR; `color_linearToSrgb` clamps negatives to 0. |
| `lab` | L 0–1, a/b about −0.4…0.4 | OKLab: lightness and two opponent axes. |
| `lch` | L 0–1, C 0–0.4, h radians | OKLCh: lightness, chroma, hue angle. |

**Returns** (see params): Round trips agree within 1/255 in 8-bit sRGB.

**Cost**: 1.9× (8.9 ms). Two 3×3 matrices and three cube roots (or cubes).

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 a = color_srgbToOklab(vec3(1.0, 0.35, 0.2));
  vec3 b = color_srgbToOklab(vec3(0.2, 0.4, 1.0));
  vec3 lab = mix(a, b, c.uv.x);
  return vec4(color_oklabToLinear(lab), 1.0);
}
```

**Common mistakes**

- Returning sRGB from `effect`: layers pass linear RGB; the output stage encodes sRGB once. Encoding twice washes colors out.
- Mixing hues in OKLCh without unwrapping them on the CPU: the gradient takes the long way round the color wheel.
- Using `pow(c, 2.2)`: dark tones come out too dark compared with CSS.

**Source**: OKLab by Björn Ottosson, "A perceptual color space for image processing" (2020; the matrices are the published definition, code offered as public domain/MIT). sRGB curves from IEC 61966-2-1.

### `color.ramp`

A color ramp of up to 8 stops in OKLab, smooth or stepped. `color_rampLch` interpolates OKLCh stops whose hues the CPU unwrapped, so a rainbow keeps its chroma.

**Declares**

```glsl
vec3 color_ramp(float t, vec4 stops[8], int count, bool stepped)
vec3 color_rampLch(float t, vec4 stops[8], int count)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `t` | 0–1 | Position along the ramp; below the first stop gives the first color. |
| `stops` | xyz color, w position | OKLab (or OKLCh with unwrapped hue in radians for `color_rampLch`), positions ascending. |
| `count` | 1–8 | Stops in use. |
| `stepped` | bool | Hold each stop's color until the next stop: posterized bands. |

**Returns** (OKLab): Convert with `color_oklabToLinear`.

**Cost**: 5.5× (25.6 ms). Up to 7 segment tests and one mix.

**Depends on**: [`color.oklab`](#coloroklab)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec4 stops[8];
  stops[0] = vec4(color_srgbToOklab(vec3(0.05, 0.02, 0.2)), 0.0);
  stops[1] = vec4(color_srgbToOklab(vec3(0.9, 0.2, 0.4)), 0.5);
  stops[2] = vec4(color_srgbToOklab(vec3(1.0, 0.85, 0.4)), 1.0);
  float t = noise_fbm(coord_aspect(c.uv, c.aspect) * 3.0 + c.time * 0.05, 4);
  vec3 lab = color_ramp(smoothstep(0.25, 0.75, t), stops, 3, c.uv.x > 0.5);
  return vec4(color_oklabToLinear(lab), 1.0);
}
```

**Common mistakes**

- Passing positions out of order: later segments are skipped and colors jump.
- Expecting a stepped ramp to be antialiased: its band edges alias. Blur the input or soften with `sdf_aastep` between two lookups.

### `color.cosinePalette`

A palette from four vec3: a + b·cos(2π(c·t + d)). Twelve numbers give a whole smooth palette; good for iridescence and generated looks.

**Declares**

```glsl
vec3 color_cosinePalette(float t, vec3 a, vec3 b, vec3 c, vec3 d)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `t` | any | Position; the palette repeats every 1/c. |
| `a, b` | 0–1 | Brightness (offset) and contrast (amplitude). |
| `c, d` | 0–2, 0–1 | Frequency and phase per channel. |

**Returns** (a ± b): Display (sRGB-encoded) values, as in the published palettes: decode with `color_srgbToLinear` before blending. Values outside 0–1 are possible.

**Cost**: 1.1× (5 ms). Three cos.

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 srgb = color_cosinePalette(c.uv.x + c.time * 0.1, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.33, 0.67));
  return vec4(color_srgbToLinear(clamp(srgb, 0.0, 1.0)), 1.0);
}
```

**Common mistakes**

- Ignoring the design tokens: a cosine palette has no token colors. Use it for accents, or derive a and b from a token color.
- Treating the result as linear: it is designed as display values and looks too dark when used directly as light.

**Source**: Cosine palettes after Inigo Quilez, "palettes" (iquilezles.org/articles/palettes).

### `color.hueRotate`

Rotates the hue in OKLab, keeping lightness and chroma, so a rotated color stays as light as it was.

**Declares**

```glsl
vec3 color_hueRotate(vec3 lab, float angle)
vec3 color_hueRotateLinear(vec3 rgb, float angle)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `lab / rgb` | OKLab / linear RGB | The color. |
| `angle` | radians | Rotation; 2π is a full turn. |

**Returns** (same space as the input): The rotated color; linear results can leave the sRGB gamut slightly.

**Cost**: 2× (9.4 ms). One sin/cos pair (plus two conversions for the linear form).

**Depends on**: [`color.oklab`](#coloroklab)

**Example** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  vec3 rgb = below.a > 0.0 ? below.rgb / below.a : vec3(0.0);
  return vec4(color_hueRotateLinear(rgb, c.time) * below.a, below.a);
}
```

**Common mistakes**

- Rotating premultiplied colors: divide by alpha first, or dark edges shift hue differently.
- Rotating a grey and expecting color: chroma 0 has no hue to turn.

### `color.blend`

The eight layer blend modes in linear RGB, composited source-over. `color_blend` takes and returns premultiplied colors (what flows between layers) and applies each mode to the straight colors, as the W3C compositing spec defines.

**Declares**

```glsl
const int COLOR_BLEND_NORMAL = 0, MULTIPLY = 1, SCREEN = 2, OVERLAY = 3, SOFT_LIGHT = 4, ADD = 5, DIFFERENCE = 6, COLOR = 7
vec4 color_blend(vec4 below, vec4 above, int mode)
vec3 color_blendMode(vec3 cb, vec3 cs, int mode)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `below, above` | premultiplied linear RGBA | Backdrop and source. |
| `cb, cs` | straight linear RGB | For `color_blendMode`: the mode's function B(cb, cs) alone. |
| `mode` | 0–7 | One of the `COLOR_BLEND_*` constants; a constant argument lets the GLSL compiler drop the other branches. |

**Returns** (premultiplied; add may exceed 1): Screen, overlay and soft-light clamp their inputs to 0–1 (their formulas assume it); multiply, add and difference keep HDR values. `color` keeps the backdrop's OKLab lightness and takes the source's hue and chroma, a perceptual version of CSS's luma-based mode.

**Cost**: 1.2× (5.7 ms). Two divisions, the mode (two conversions for `color`), one mix.

**Depends on**: [`color.oklab`](#coloroklab)

**Example** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  vec4 above = vec4(vec3(0.9, 0.5, 0.2) * 0.8, 0.8);
  int mode = int(floor(c.uv.x * 8.0));
  return color_blend(below, above, mode);
}
```

**Common mistakes**

- Blending sRGB values: screen and add in sRGB make light too strong and muddy the midtones. Blend linear.
- Passing straight (not premultiplied) colors to `color_blend`: semi-transparent edges get dark fringes.
- Expecting `color` to match CSS `mix-blend-mode: color` exactly: Pottery's keeps OKLab lightness, which is closer to how it looks.

**Source**: Separable blend formulas from the W3C Compositing and Blending Level 1 specification.

## `finish`: Finishing

### `finish.tonemap`

Tone mapping: brings light that was added up past 1 back into 0–1 without clipping. Reinhard is the softest, tanh keeps more midtone contrast, ACES is filmic with a gentle toe.

**Declares**

```glsl
vec3 finish_reinhard(vec3 x)
vec3 finish_tanh(vec3 x)
vec3 finish_aces(vec3 x)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `x` | linear, ≥ 0 | Linear light; scale it by an exposure first. |

**Returns** (0–1 linear): Still linear: the output stage encodes sRGB.

**Cost**: 1.1× (5 ms). One division (Reinhard), one tanh, or a rational polynomial (ACES).

**Depends on**: nothing

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 light = vec3(4.0, 2.2, 1.0) * exp(-6.0 * length(coord_aspect(c.uv, c.aspect)));
  float third = floor(c.uv.x * 3.0);
  vec3 mapped = third < 1.0 ? finish_reinhard(light) : third < 2.0 ? finish_tanh(light) : finish_aces(light);
  return vec4(mapped, 1.0);
}
```

**Common mistakes**

- Tone mapping each layer: map once, after the light has been added up, or bright overlaps flatten.
- Tone mapping sRGB values: the curve then applies twice to the midtones.

**Source**: ACES filmic fit by Krzysztof Narkowicz, "ACES Filmic Tone Mapping Curve" (2016, published constants).

### `finish.dither`

The output dither: ±0.5/255 of interleaved gradient noise, added after sRGB encoding so smooth gradients do not band in 8 bits. The compiler adds it to every program's last line; call it yourself only when writing an 8-bit intermediate.

**Declares**

```glsl
vec3 finish_dither(vec3 c, vec2 fragCoord)
vec4 finish_dither(vec4 premultiplied, vec2 fragCoord)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `c` | 0–1 encoded | The value about to be quantized to 8 bits (sRGB or `x/(1+x)` encoded). |
| `fragCoord` | device px | `gl_FragCoord.xy`. |

**Returns** (c ± 0.5/255): The dithered value; the premultiplied form scales the dither by alpha so transparent pixels stay transparent.

**Cost**: 1.1× (4.9 ms). One IGN.

**Depends on**: [`noise.ign`](#noiseign)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 lin = vec3(0.02, 0.03, 0.06) * (1.0 - c.uv.y);
  vec3 srgb = color_linearToSrgb(lin);
  srgb = finish_dither(srgb, gl_FragCoord.xy);
  return vec4(color_srgbToLinear(srgb), 1.0);
}
```

**Common mistakes**

- Dithering linear values: ±0.5/255 in linear is far too much in the shadows and invisible in the highlights. Dither the encoded value.
- Using it as grain: it is meant to be invisible. For a visible texture use `finish_grain`.

### `finish.grain`

Visible film grain: a per-cell random value, applied in a roughly perceptual space so it reads evenly from shadows to highlights. Change the seed about 24 times a second for moving grain.

**Declares**

```glsl
float finish_grain(vec2 px, float size, float seed)
vec3 finish_applyGrain(vec3 linear, float grain, float amount)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `px` | device px | `gl_FragCoord.xy`, so grain stays at pixel scale. |
| `size` | 1–4 | Grain cell size in device pixels. |
| `seed` | whole numbers | Changes the pattern; `floor(c.time * 24.0)` animates it. |
| `amount` | 0–0.15 | Strength; 0.04–0.08 reads as film. |

**Returns** (grain −0.5…0.5; color linear): The grain value, and the color with grain applied.

**Cost**: 1.4× (6.6 ms). One hash, two square roots.

**Depends on**: [`noise.hash`](#noisehash)

**Example** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  float g = finish_grain(gl_FragCoord.xy, 1.5, floor(c.time * 24.0) + c.seed);
  return vec4(finish_applyGrain(below.rgb, g, 0.06), below.a);
}
```

**Common mistakes**

- Putting grain inside a T2 field: it is upscaled into blurry blotches. Grain goes in a full-resolution pointwise layer.
- Animating the seed with `c.time` directly: a new pattern every frame at 60 fps looks like static, not film.

### `finish.bayer`

Ordered (Bayer) dither thresholds for 2×2, 4×4 or 8×8 matrices: compare a value with it to get a retro, patterned two-tone look.

**Declares**

```glsl
float finish_bayer(vec2 px, int size)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `px` | pixels | Pixel coordinates; divide by a cell size for chunky pixels. |
| `size` | 2, 4, 8 | Matrix size. |

**Returns** ((0, 1)): Thresholds (i + 0.5) / size², spread so neighbours differ most.

**Cost**: 1.9× (8.9 ms). Up to 3 bit-interleave steps.

**Depends on**: nothing

**Example** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  vec2 cell = floor(gl_FragCoord.xy / 3.0);
  float lum = dot(color_linearToSrgb(below.rgb), vec3(0.2126, 0.7152, 0.0722));
  float on = step(finish_bayer(cell, 8), lum);
  return vec4(mix(vec3(0.02, 0.02, 0.05), vec3(0.6, 1.0, 0.7), on), 1.0);
}
```

**Common mistakes**

- Comparing with linear luminance: the pattern then looks too dark. Compare in sRGB (perceptual) terms.
- Using CSS px for chunky pixels on a 2× screen: cells become half as big as intended. Use device px (`gl_FragCoord`).

**Source**: Ordered dithering after Bryce Bayer, "An optimum method for two-level rendition of continuous-tone pictures" (1973).

### `finish.halftoneCell`

Halftone screens: a rotated grid of cells, each with its center (to sample the tone there) and a dot whose area matches a coverage. Print and comic looks; one screen per channel at different angles gives CMYK.

**Declares**

```glsl
vec4 finish_halftoneCell(vec2 px, float size, float angle)
float finish_halftoneDot(vec2 local, float coverage)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `px` | pixels | Pixel coordinates (`c.px` or `gl_FragCoord.xy`). |
| `size` | 4–40 | Cell size in the units of px. |
| `angle` | radians | Screen angle; 15°, 75°, 0°, 45° are the classic CMYK set. |
| `coverage` | 0–1 | Ink share of the cell; 1 − lightness for dark dots on paper. |

**Returns** (cell: xy −0.5…0.5, zw px; dot 0–1): Cell: position inside the cell and the cell center in px. Dot: antialiased ink coverage.

**Cost**: 1.3× (5.9 ms). Two rotations, one sqrt, one aastep.

**Depends on**: [`coord.rotate2`](#coordrotate2), [`sdf.aastep`](#sdfaastep)

**Example** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec4 cell = finish_halftoneCell(c.px, 10.0, 0.26);
  float tone = noise_fbm(cell.zw / c.res.y * 3.0, 3);
  float ink = finish_halftoneDot(cell.xy, 1.0 - tone);
  return vec4(mix(vec3(0.96, 0.94, 0.9), vec3(0.1, 0.1, 0.2), ink), 1.0);
}
```

**Common mistakes**

- Sampling the tone at the pixel instead of the cell center: dots get ragged edges that follow the image.
- Setting the radius from coverage linearly: mid-greys come out too light; this chunk matches area, not radius.

### `finish.vignette`

An elliptical vignette that follows the canvas shape: a multiplier that darkens (or fades) toward the corners.

**Declares**

```glsl
float finish_vignette(vec2 uv, float radius, float softness)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `uv` | 0–1 | Canvas uv. |
| `radius` | 0–1.5 | Where darkening starts: 1 touches the edge midpoints, 1.41 the corners. |
| `softness` | > 0 | Width of the falloff. |

**Returns** (0–1): 1 in the middle, 0 past radius + softness.

**Cost**: 1.2× (5.5 ms). One length, one smoothstep.

**Depends on**: nothing

**Example** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  float v = finish_vignette(c.uv, 0.6, 0.8);
  return vec4(below.rgb * mix(0.35, 1.0, v), below.a);
}
```

**Common mistakes**

- Multiplying straight to 0: corners go pitch black on light themes. Mix toward a floor, e.g. `mix(0.35, 1.0, v)`.
- Applying it to alpha in a premultiplied color without the rgb: scale all four channels together.

### `finish.edgeFade`

Fades the effect out toward chosen edges, so a canvas blends into the page instead of ending in a hard line.

**Declares**

```glsl
float finish_edgeFade(vec2 uv, vec4 widths)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `uv` | 0–1 | Canvas uv. |
| `widths` | 0–0.5 each | Fade width per edge in CSS order: top, right, bottom, left. 0 keeps that edge hard. |

**Returns** (0–1): A multiplier for the premultiplied color.

**Cost**: 1.1× (5.2 ms). Four smoothsteps.

**Depends on**: nothing

**Example** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  return below * finish_edgeFade(c.uv, vec4(0.0, 0.0, 0.3, 0.0));
}
```

**Common mistakes**

- Fading only rgb: the canvas still covers the page; with premultiplied colors multiply alpha too.
- Fading in uv on a very wide canvas: the side fades look much wider than the top one; scale widths by the aspect.

### `finish.applyReveal`

Applies the intro reveal (`c.reveal`, 0→1): fading in, growing from the center, or rising from the bottom, with a soft edge. The compiler calls it for a generator that declares `reveal`; call it yourself in the other kinds, or in a generator that declares `reveal: "none"`.

**Declares**

```glsl
const int FINISH_REVEAL_NONE = 0, ALPHA = 1, RADIUS = 2, HEIGHT = 3
vec4 finish_applyReveal(vec4 premultiplied, float reveal, int mode, vec2 uv, float aspect)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `premultiplied` | premultiplied RGBA | The layer's color. |
| `reveal` | 0–1 | `c.reveal`; already eased by the runtime. |
| `mode` | 0–3 | Matches `reveal` in `defineEffect`: none, alpha, radius, height. |
| `uv, aspect` | 0–1, > 0 | `c.uv`, `c.aspect`. |

**Returns** (premultiplied RGBA): Fully hidden at 0, untouched at 1.

**Cost**: 1.5× (6.9 ms). One length and one smoothstep at most.

**Depends on**: [`coord.aspect`](#coordaspect)

**Example** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  float r = fract(c.time * 0.25);
  return finish_applyReveal(below, r, FINISH_REVEAL_RADIUS, c.uv, c.aspect);
}
```

**Common mistakes**

- Calling it in a generator that declares `reveal`: the compiler already applies that reveal, and reading `c.reveal` there is a compile error.
- Easing `c.reveal` again: the runtime eases it already; a second ease makes the start sluggish.
- Revealing only rgb: the hidden part still blocks the page behind; multiply all four channels (this chunk does).

## `composite`: Compositing between passes

### `composite.mipBloom`

Cheap bloom: four reads of a mipmapped field at LOD 2–5, each level weighing √2 times the one before it (0.14, 0.20, 0.28, 0.39). No blur passes; the field needs mipmaps, which the runtime builds for a gather's input only when the effect's own code calls `textureLod`.

**Declares**

```glsl
vec3 composite_mipBloom(sampler2D field, vec2 uv)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `field` | mipmapped, linear filtering | A gather's `below`: the layers below it, drawn at the canvas's resolution (the runtime has no half-resolution input for a gather). LOD 2–5 there are blurs 4 to 32 device px wide; the catalog's `bloom` reads one level higher, LOD 3–6, for the reach a half-resolution field's 2–5 would have. |
| `uv` | 0–1 | Canvas uv. |

**Returns** (linear, ≥ 0): The glow, to add (times an intensity) on top of the sharp image before tone mapping.

**Cost**: 7.1× (33.3 ms). Four texture reads.

**Tier**: T2: a mipmapped input is an extra pass and its mipmaps are rebuilt every frame the layers below change. On SwiftShader at 1280×720 the mipmaps of a full-resolution float texture cost about 10× the baseline and each read of the mip chain 5–6×.

**Depends on**: nothing

**Example** (`gather`)

```glsl
vec4 effect(Ctx c, sampler2D below) {
  vec3 sharp = textureLod(below, c.uv, 0.0).rgb;
  vec3 glow = composite_mipBloom(below, c.uv);
  return vec4(finish_reinhard(sharp + 1.5 * glow), 1.0);
}
```

**Common mistakes**

- Calling only this chunk: the compiler looks for `textureLod` in the effect's own code to give `below` mipmaps, and does not see the call inside the chunk. Without them every LOD reads level 0 and the bloom is just a brighter copy. Read the sharp image with `textureLod(below, c.uv, 0.0)`.
- Blooming the whole image: everything glows and contrast drops. A gather cannot threshold its input before the mipmaps are built, so threshold the glow this returns, as `bloom` does.

**Source**: Bloom from a chain of downsampled levels after Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014. The weights are Pottery's own rule (a factor of √2 per level, normalized).

### `composite.bicubicUp`

Smooth upsampling of a low-resolution field with a cubic B-spline in four bilinear reads: no blocky pixels and no ringing when a 0.5× or 0.35× field is stretched to the canvas.

**Declares**

```glsl
vec4 composite_bicubicUp(sampler2D tex, vec2 uv)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `tex` | linear filtering | The low-resolution field; it must use LINEAR filtering. Level 0 is read even when it has mipmaps. |
| `uv` | 0–1 | Canvas uv. |

**Returns** (within the field's range): The filtered value; slightly softer than the field, never sharper.

**Cost**: 6.9× (32.1 ms). Four texture reads and the weights.

**Depends on**: nothing

**Example** (`gather`)

```glsl
vec4 effect(Ctx c, sampler2D below) {
  return composite_bicubicUp(below, c.uv);
}
```

**Common mistakes**

- Sampling a NEAREST texture: the four reads collapse to texels and the result is blocky.
- Using it for full-resolution input: it only blurs; plain `texture` is right at 1×.

**Source**: Written from the published method: cubic B-spline filtering in four bilinear reads, Sigg & Hadwiger, "Fast Third-Order Texture Filtering", GPU Gems 2, ch. 20 (2005); the same pairing of weights is described by Ruijters, ter Haar Romeny & Suetens, "Efficient GPU-Based Texture Interpolation using Uniform B-Splines", Journal of Graphics Tools 13(4), 2008. The weights are the uniform cubic B-spline's basis functions; no code was taken from either.

### `composite.encodeHdr8`

Stores light above 1 in an 8-bit buffer as x/(1+x) and reads it back: the fallback when float render targets are missing.

**Declares**

```glsl
vec4 composite_encodeHdr8(vec4 c)
vec4 composite_decodeHdr8(vec4 e)
```

| Parameter | Range | Meaning |
| --- | --- | --- |
| `c` | linear, ≥ 0 | Light to store; alpha passes through. |
| `e` | 0–1 | A value read from the 8-bit buffer. |

**Returns** (encode 0–1; decode 0–249): Decode caps at 249 (0.996 encoded) so a full-white texel does not become infinite.

**Cost**: 1.1× (5.3 ms). One division.

**Depends on**: nothing

**Example** (`gather`)

```glsl
vec4 effect(Ctx c, sampler2D below) {
  vec4 hdr = composite_decodeHdr8(texture(below, c.uv));
  return composite_encodeHdr8(hdr * 1.2);
}
```

**Common mistakes**

- Writing the encoded value without dither: 8 bits of x/(1+x) band in dark areas. Dither (`finish_dither`) before the write.
- Filtering or mipmapping the encoded buffer and decoding after: the average of encoded values is darker than the encoded average.

## Names to chunks

| GLSL name | Chunk |
| --- | --- |
| `color_blend` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_ADD` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_COLOR` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_DIFFERENCE` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_MULTIPLY` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_NORMAL` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_OVERLAY` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_SCREEN` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_SOFT_LIGHT` | [`color.blend`](#colorblend) |
| `color_blendMode` | [`color.blend`](#colorblend) |
| `color_cosinePalette` | [`color.cosinePalette`](#colorcosinepalette) |
| `color_hueRotate` | [`color.hueRotate`](#colorhuerotate) |
| `color_hueRotateLinear` | [`color.hueRotate`](#colorhuerotate) |
| `COLOR_LINEAR_TO_LMS` | [`color.oklab`](#coloroklab) |
| `color_linearToOklab` | [`color.oklab`](#coloroklab) |
| `color_linearToSrgb` | [`color.oklab`](#coloroklab) |
| `COLOR_LMS_TO_LINEAR` | [`color.oklab`](#coloroklab) |
| `COLOR_LMS_TO_OKLAB` | [`color.oklab`](#coloroklab) |
| `COLOR_OKLAB_TO_LMS` | [`color.oklab`](#coloroklab) |
| `color_oklabToLinear` | [`color.oklab`](#coloroklab) |
| `color_oklabToOklch` | [`color.oklab`](#coloroklab) |
| `color_oklabToSrgb` | [`color.oklab`](#coloroklab) |
| `color_oklchToOklab` | [`color.oklab`](#coloroklab) |
| `color_ramp` | [`color.ramp`](#colorramp) |
| `color_rampLch` | [`color.ramp`](#colorramp) |
| `color_srgbToLinear` | [`color.oklab`](#coloroklab) |
| `color_srgbToOklab` | [`color.oklab`](#coloroklab) |
| `composite_bicubicUp` | [`composite.bicubicUp`](#compositebicubicup) |
| `composite_decodeHdr8` | [`composite.encodeHdr8`](#compositeencodehdr8) |
| `composite_encodeHdr8` | [`composite.encodeHdr8`](#compositeencodehdr8) |
| `composite_mipBloom` | [`composite.mipBloom`](#compositemipbloom) |
| `coord_aspect` | [`coord.aspect`](#coordaspect) |
| `coord_aspectInverse` | [`coord.aspect`](#coordaspect) |
| `coord_cartesian` | [`coord.polar`](#coordpolar) |
| `coord_fit` | [`coord.fit`](#coordfit) |
| `COORD_FIT_CONTAIN` | [`coord.fit`](#coordfit) |
| `COORD_FIT_COVER` | [`coord.fit`](#coordfit) |
| `COORD_FIT_STRETCH` | [`coord.fit`](#coordfit) |
| `coord_perspective` | [`coord.perspective`](#coordperspective) |
| `coord_polar` | [`coord.polar`](#coordpolar) |
| `coord_rot` | [`coord.rotate2`](#coordrotate2) |
| `coord_rotate2` | [`coord.rotate2`](#coordrotate2) |
| `finish_aces` | [`finish.tonemap`](#finishtonemap) |
| `finish_applyGrain` | [`finish.grain`](#finishgrain) |
| `finish_applyReveal` | [`finish.applyReveal`](#finishapplyreveal) |
| `finish_bayer` | [`finish.bayer`](#finishbayer) |
| `finish_dither` | [`finish.dither`](#finishdither) |
| `finish_edgeFade` | [`finish.edgeFade`](#finishedgefade) |
| `finish_grain` | [`finish.grain`](#finishgrain) |
| `finish_halftoneCell` | [`finish.halftoneCell`](#finishhalftonecell) |
| `finish_halftoneDot` | [`finish.halftoneCell`](#finishhalftonecell) |
| `finish_reinhard` | [`finish.tonemap`](#finishtonemap) |
| `FINISH_REVEAL_ALPHA` | [`finish.applyReveal`](#finishapplyreveal) |
| `FINISH_REVEAL_HEIGHT` | [`finish.applyReveal`](#finishapplyreveal) |
| `FINISH_REVEAL_NONE` | [`finish.applyReveal`](#finishapplyreveal) |
| `FINISH_REVEAL_RADIUS` | [`finish.applyReveal`](#finishapplyreveal) |
| `finish_tanh` | [`finish.tonemap`](#finishtonemap) |
| `finish_vignette` | [`finish.vignette`](#finishvignette) |
| `noise_fbm` | [`noise.fbm`](#noisefbm) |
| `NOISE_FBM_ROT` | [`noise.fbm`](#noisefbm) |
| `noise_hash11` | [`noise.hash`](#noisehash) |
| `noise_hash21` | [`noise.hash`](#noisehash) |
| `noise_hash22` | [`noise.hash`](#noisehash) |
| `noise_hash33` | [`noise.hash`](#noisehash) |
| `noise_ign` | [`noise.ign`](#noiseign) |
| `noise_pcg` | [`noise.hash`](#noisehash) |
| `noise_pcg2d` | [`noise.hash`](#noisehash) |
| `noise_pcg3d` | [`noise.hash`](#noisehash) |
| `NOISE_PERLIN_GRADS` | [`noise.perlin3`](#noiseperlin3) |
| `noise_perlin3` | [`noise.perlin3`](#noiseperlin3) |
| `noise_perlinCorner` | [`noise.perlin3`](#noiseperlin3) |
| `NOISE_SIMPLEX_GRADS` | [`noise.simplex2`](#noisesimplex2) |
| `noise_simplex2` | [`noise.simplex2`](#noisesimplex2) |
| `noise_simplexCorner` | [`noise.simplex2`](#noisesimplex2) |
| `noise_unorm` | [`noise.hash`](#noisehash) |
| `noise_value2` | [`noise.value2`](#noisevalue2) |
| `noise_voronoi` | [`noise.voronoi`](#noisevoronoi) |
| `noise_warp1` | [`noise.warp1`](#noisewarp1) |
| `noise_warp2` | [`noise.warp2`](#noisewarp2) |
| `pattern_curtain` | [`pattern.ribbon`](#patternribbon) |
| `pattern_curveGlow` | [`pattern.curveGlow`](#patterncurveglow) |
| `pattern_hashCells` | [`pattern.hashCells`](#patternhashcells) |
| `pattern_idwBlend` | [`pattern.idwPoints`](#patternidwpoints) |
| `pattern_idwPoint` | [`pattern.idwPoints`](#patternidwpoints) |
| `pattern_metaball` | [`pattern.metaball`](#patternmetaball) |
| `pattern_metaballs` | [`pattern.metaball`](#patternmetaball) |
| `pattern_polarRays` | [`pattern.polarRays`](#patternpolarrays) |
| `pattern_ribbon` | [`pattern.ribbon`](#patternribbon) |
| `pattern_sineDist` | [`pattern.curveGlow`](#patterncurveglow) |
| `pattern_triWarp` | [`pattern.triWarp`](#patterntriwarp) |
| `sdf_aastep` | [`sdf.aastep`](#sdfaastep) |
| `sdf_arc` | [`sdf.arc`](#sdfarc) |
| `sdf_box` | [`sdf.box`](#sdfbox) |
| `sdf_capsule` | [`sdf.capsule`](#sdfcapsule) |
| `sdf_capsuleTrail` | [`sdf.capsuleTrail`](#sdfcapsuletrail) |
| `sdf_circle` | [`sdf.circle`](#sdfcircle) |
| `sdf_fill` | [`sdf.aastep`](#sdfaastep) |
| `sdf_fillPx` | [`sdf.aastep`](#sdfaastep) |
| `sdf_ring` | [`sdf.ring`](#sdfring) |
| `sdf_roundedBox` | [`sdf.roundedBox`](#sdfroundedbox) |
| `sdf_segment` | [`sdf.capsule`](#sdfcapsule) |
| `sdf_smin` | [`sdf.smin`](#sdfsmin) |
| `sdf_smin2` | [`sdf.smin`](#sdfsmin) |
| `sdf_stroke` | [`sdf.aastep`](#sdfaastep) |
