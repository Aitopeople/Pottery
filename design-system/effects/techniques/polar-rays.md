# Polar rays

Light shafts fanning from a point: god rays, a spotlight through haze, a sunburst.

## What it draws

Uneven beams of light that spread from a source above or beside the content, with a glow at the source. In the
[look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) it is **신의 빛줄기 히어로**
(god-ray hero), where the origin follows the pointer over a mesh gradient. The catalog's `light-rays` is built on
it.

## The idea

Work in polar coordinates around the source: the ray pattern depends only on the angle, and the brightness falls
off with the radius. `pattern_polarRays` adds two cosines of the angle with ray counts `n` and `n + 3`, so they
beat against each other and the rays come out uneven, then sharpens them with a power. The count is rounded down
to a whole number so the pattern meets itself at ±π with no seam. Multiply by an exponential radial falloff, add a
small glow at the source, and let a slow noise read along the ray directions make the beams flicker. Never feed
the raw angle to noise: it jumps from π to −π. Feed the direction vector `(cos a, sin a)` instead.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "polar-rays-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Uneven light rays from a point, with a glow", ko: "한 점에서 퍼지는 고르지 않은 빛줄기와 광원 빛무리" },
  props: {
    color: { type: "color", default: "--color-primary" },
    origin: { type: "vec2", default: [0, 0.65], bindable: ["pointer"] },
    count: { type: "number", default: 14, range: [2, 40] },
    sharpness: { type: "number", default: 4, range: [1, 16] },
    falloff: { type: "number", default: 2.5, range: [0.5, 8] },
    intensity: { type: "number", default: 1.2, range: [0, 3] },
  },
  uses: ["coord.aspect", "pattern.polarRays", "noise.value2", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec2 d = p - p_origin;
  float r = length(d);
  float rays = pattern_polarRays(p, p_origin, p_count, p_sharpness, c.time * 0.2);
  // Flicker along each ray: noise read on the direction vector, which has no seam (the angle does).
  vec2 dir = d / max(r, 1e-4);
  rays *= 0.6 + 0.4 * noise_value2(dir * 4.0 + vec2(c.time * 0.3, c.seed));
  float light = rays * exp(-p_falloff * r) + 0.4 * exp(-14.0 * r);
  // Premultiplied, with the light as coverage: it reads on light pages too.
  float a = clamp(light * p_intensity, 0.0, 1.0);
  return vec4(color_oklabToLinear(p_color.xyz) * a, a);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `origin` | about ±1 | Where the light is, in `coord_aspect` units. Just above the top edge (y ≈ 0.6) reads as sky light. Bind it to the pointer for a flashlight. |
| `count` | 2–40 | Rays around the full circle. 8–16 is god rays; 30+ a fine sunburst. |
| `sharpness` | 1–16 | Higher makes thinner, more separate rays. 2–5 hazy, 8+ crisp. |
| `falloff` | 0.5–8 | Radial fade. Low values reach the far corners; 3–4 stays near the source. |
| `intensity` | 0–3 | Coverage gain. Above 2 the beams merge near the source. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **5.5×**. `pattern.polarRays`
is 2.2× (an atan, two cos, a pow), the value-noise flicker 2.3×. T1 with room to spare.

- Drop the flicker for a still look and the cost nearly halves.
- Several colored ray sets (one per token) each cost the same again; two is plenty.

## Common mistakes

- **No radial falloff.** The rays reach the corners at full strength and look like a pinwheel.
- **Noise on the angle.** `noise(vec2(a * k, t))` shows a hard line where the angle wraps. Use the direction.
- **A fractional ray count with your own cosines.** `cos(a * 7.5)` does not meet itself at ±π: a seam. The chunk
  floors the count; do the same in hand-written variants.
- **Adding light with alpha-over on dark backgrounds, or adding it on light ones.** On a dark page, `blend="add"`
  or `"screen"` in linear RGB looks like light. On a light page added light vanishes; keep the premultiplied
  coverage of the sketch, or `themes: { light: "ink" }`.
- **Aliasing at high sharpness.** Very thin rays far from the source get thinner than a pixel and shimmer as they
  turn. Keep sharpness under ~10, or fade with distance.
- **Precision near the origin.** `atan` and the division are unstable at `r = 0`; the chunk nudges `d`, the sketch
  clamps `r`. A hand-written version must too.

## Combining

- Over [`idw-points`](idw-points.md) with `blend="screen"`: the god-ray hero.
- Bind `origin` to the pointer (`{ bind: "pointer", axis: "xy", to: … }`) for `cursor-light`.
- Add `composite.mipBloom` in a T2 bloom layer above for a hot source.
- Mask the rays by a shape ([`sdf-ops`](sdf-ops.md)) to make light pour out of a window or a logo.

## Sources

- The Book of Shaders, "Shapes" (polar shapes): https://thebookofshaders.com/07/
- Paper Shaders' god rays (Apache-2.0; studied for the angular noise and the glow, not copied):
  https://shaders.paper.design/
- Kenny Mitchell, "Volumetric Light Scattering as a Post-Process", GPU Gems 3 ch. 13 (the screen-space idea the
  look imitates): https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process
