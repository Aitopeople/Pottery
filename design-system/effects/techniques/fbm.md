# Fractal Brownian motion (fbm)

Layers of the same noise at doubling frequency and falling amplitude: clouds, smoke, mist, terrain, paper.

## What it draws

Soft, self-similar texture with detail at every scale: a cloudy backdrop, drifting fog, a mottled surface, the
irregular edge of a shape. In the [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)
it is the field under **레트로 디더** (retro dither) and **3D 물결 그라디언트** (3D wave gradient), and the raw
material of every domain-warp look (**흐르는 잉크**, flowing ink). The catalog's `grain-gradient`,
`flow-field` and `paper-texture` use it.

## The idea

One octave of smooth noise is blobby and dull. Add a second octave at twice the frequency and half the
amplitude, then a third, and so on: each adds finer detail without changing the large shapes. The amplitude kept
per octave (`gain`) sets the character: 0.5 is the classic cloud, higher is rougher, lower is smoother. Rotating
the domain a little between octaves (`noise_fbm` does) stops the lattices of all octaves lining up in visible
grid lines. The sum is normalized to 0–1 but clusters around 0.5, so stretch it with `smoothstep` before it picks
a color. Variants: `abs(2n − 1)` gives billowy "turbulence"; `1 − abs(2n − 1)` gives sharp ridges.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "fbm-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Drifting fbm clouds between two tokens", ko: "두 토큰 사이를 흐르는 fbm 구름" },
  props: {
    colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary"], min: 2, max: 2 },
    scale: { type: "number", default: 3, range: [1, 8] },
    octaves: { type: "int", default: 5, range: [1, 5] },
    gain: { type: "number", default: 0.5, range: [0.3, 0.7] },
    contrast: { type: "number", default: 0.2, range: [0.05, 0.4] },
    speed: { type: "number", default: 0.08, range: [0, 0.5] },
  },
  uses: ["coord.aspect", "noise.fbm", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect) * p_scale;
  // Drift along one axis; the seed moves the other, so two canvases differ.
  p += vec2(c.time * p_speed, c.seed * 7.31);
  float n = noise_fbm(p, p_octaves, p_gain);
  // fbm clusters near 0.5: stretch it before it picks a color.
  float t = smoothstep(0.5 - p_contrast, 0.5 + p_contrast, n);
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, t)), 1.0);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `scale` | 1–8 | Features per canvas height. 2–4 is clouds; 8 is fine mottling. |
| `octaves` | 1–5 | Detail levels. 3 is soft, 5 crisp. Above 5 the chunk stops: smaller detail is under a pixel. |
| `gain` | 0.3–0.7 | Amplitude kept per octave. 0.5 classic; 0.65 rough and grainy; 0.35 smooth and blobby. |
| `contrast` | 0.05–0.4 | Half-width of the stretch around 0.5. Small values make hard-edged islands; 0.3+ a soft haze. |
| `speed` | 0–0.5 | Drift in noise units per second. 0.05–0.15 reads as weather; above 0.3 as wind. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **11.7×**. `noise.fbm` at 5
octaves is 10.6×; each octave is one value-noise call (2.3×), so the cost is about linear in `octaves`. T1.

- Fewer octaves first: 3 octaves cost about 60% of 5 and look the same on a soft backdrop. On a coarse pointer the
  budget is 3.
- Calling fbm more than three times per pixel is a domain warp: use [`domain-warp`](domain-warp.md) and T2.
- For a static texture (paper), declare T0: it renders once.

## Common mistakes

- **Expecting full contrast.** fbm rarely leaves 0.2–0.8; mapped straight to a ramp it looks washed out. Stretch it.
- **Animating by adding time to both axes.** The whole field slides diagonally like a scrolling picture. Move one
  axis, or use `noise_perlin3` with time as the third axis so it evolves in place.
- **`fract(sin(…))` hashes in a hand-made noise.** They differ between GPUs and band on mobile; the compiler
  rejects them. Build on `noise.hash` (integer PCG).
- **Large coordinates.** `p * 50.0 + c.time` reaches thousands of units; the cell-local position loses precision
  and the noise turns blocky. Keep the scale modest and the drift slow. Time wraps at 1000 s, which shows as a jump
  once every ~17 minutes; make long drifts periodic if that matters.
- **Banding in dark fog.** A low-contrast dark field bands; the output dither covers it. Grain is a separate,
  visible choice (`finish.grain`), not a fix.
- **Too many octaves on a small canvas.** Octaves finer than a pixel only shimmer when the field moves.

## Combining

- Feed `p + amount * (vec2(fbm(p), fbm(p + 5.2)) - 0.5)` into another fbm: that is [`domain-warp`](domain-warp.md).
- Map it through a token ramp ([`palettes`](palettes.md)) instead of a two-color mix.
- Break the edge of a mask with it ([`reveal-masks`](reveal-masks.md)) or the hem of a ribbon ([`ribbons`](ribbons.md)).
- Quantize it with Bayer for the retro look ([`halftone-dither`](halftone-dither.md)).

## Sources

- Inigo Quilez, "fBM": https://iquilezles.org/articles/fbm/
- The Book of Shaders, "Fractal Brownian Motion": https://thebookofshaders.com/13/
- Jarzynski & Olano, "Hash Functions for GPU Rendering", JCGT 2020: https://www.jcgt.org/published/0009/03/02/
