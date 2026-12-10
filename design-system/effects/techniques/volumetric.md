# Volumetric accumulation

Marching a ray through a glowing, absorbing volume and adding up its light: plasma, light pillars, glowing fog.

## What it draws

Light that seems to have depth: a twisting column of plasma, a pillar of light, glowing smoke with a bright core.
In the [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) it is **볼류메트릭 빛**
(volumetric light), followed by a bloom. The catalog's `plasma-volume` is built on it.

## The idea

For each pixel, shoot a ray from a camera into a 3D volume and take a fixed number of steps along it. At each step,
read the density of the volume there; the density both emits light and absorbs what is behind it. Keep a
transmittance `T` (how much of the background still shows, starting at 1): each step adds `T × emission ×
density × step` to the color and multiplies `T` by `exp(−density × step)`. At the end, `1 − T` is the alpha.
This emission–absorption model is what makes it work on any background: on a dark page it glows, on a light page
it reads as colored fog. The density itself is cheap math, a soft column twisted by rotating its cross-section
with height. Light adds up past 1 near the core, so tone-map once at the end. A fixed step count and an early
exit when `T` is nearly 0 keep the cost bounded.

## Sketch

`generator` · `T2` · a half-resolution field plus the composite (two passes)

```ts
defineEffect({
  name: "volumetric-sketch",
  kind: "generator",
  tier: "T2",
  description: { en: "A twisting emissive column with absorption", ko: "빛을 내고 흡수하는 꼬인 기둥" },
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-info"], min: 2, max: 2 },
    density: { type: "number", default: 6, range: [1, 20] },
    twist: { type: "number", default: 2.5, range: [0, 6] },
    exposure: { type: "number", default: 1.5, range: [0.2, 4] },
    speed: { type: "number", default: 0.4, range: [0, 2] },
  },
  uses: ["coord.aspect", "coord.rotate2", "finish.tonemap", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // The camera sits 1.6 units in front of the column. (A vec3 of literals other than 0 and 1 reads as a color
  // to the compiler, which warns; a scaled axis does not.)
  vec3 ro = -1.6 * vec3(0.0, 0.0, 1.0);
  vec3 rd = normalize(vec3(p, 1.0));
  vec3 inner = color_oklabToLinear(p_colors[0].xyz);
  vec3 outer = color_oklabToLinear(p_colors[1].xyz);
  // A fixed step count (T2 allows 64): 40 steps over 3.2 units of depth.
  float dt = 3.2 / 40.0;
  float trans = 1.0;
  vec3 light = vec3(0.0);
  for (int i = 0; i < 40; i++) {
    vec3 x = ro + rd * (0.2 + float(i) * dt);
    // Twist the column's cross-section as it rises; the time term turns it.
    x.xz = coord_rotate2(x.xz, x.y * p_twist + c.time * p_speed);
    // A soft, lumpy column: density falls off from the axis, modulated by a cheap periodic pattern.
    float r = length(x.xz + 0.12 * vec2(sin(x.y * 5.0), cos(x.y * 4.0)));
    float rho = p_density * exp(-r * r * 30.0) * (0.6 + 0.4 * sin(x.y * 7.0 + 3.0 * x.x));
    // Emission-absorption: add what this step emits, scaled by what still shows through.
    light += trans * mix(inner, outer, clamp(r * 4.0, 0.0, 1.0)) * rho * dt;
    trans *= exp(-rho * dt);
    if (trans < 0.01) break;
  }
  float a = 1.0 - trans;
  // Tone-map the added light once; premultiplied color cannot exceed alpha.
  vec3 rgb = min(finish_tanh(light * p_exposure), vec3(a));
  return vec4(rgb, a);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `density` | 1–20 | Extinction. Low is a thin glow you see through; high is an opaque, smoky core. |
| `twist` | 0–6 | Radians of twist per unit of height. 0 is a straight pillar; 3–5 a corkscrew. |
| `exposure` | 0.2–4 | Light before the tone map. Raise it when density is low. |
| `speed` | 0–2 | Rotation of the volume. 0.2–0.6 is calm. |
| steps | 24–64 | Loop count (40 in the sketch). Fewer steps band in depth (slices); T1 allows 24, T2 64. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **20.9×**. The cost is steps ×
the density function (here a rotation, two sin/cos pairs and an exp). As T2 the field renders at half resolution,
a quarter of the pixels, which is what makes 40 steps affordable: at full resolution the same loop would cost about
four times as much, past T2's 64×.

Bring it down in this order: a cheaper density (no noise; periodic functions instead), fewer steps with a little
jitter of the start (`noise_ign`) to hide the slicing, then the field scale (0.35×). Noise inside the loop
(`noise_perlin3` is 9.2× per call) multiplies by the step count: 40 calls is far over any budget.

## Common mistakes

- **Accumulating without transmittance.** Adding density alone gives a glow that never occludes and cannot show on a
  light page; it also saturates to a flat blob. Keep `T`.
- **Variable step counts.** Loops need a constant bound; break early on `T < 0.01`, never loop on a condition.
- **Too few steps.** Visible slices (rings or bands in depth). Add per-pixel jitter to the start distance
  (`noise_ign(gl_FragCoord.xy) * dt`) and the slices become fine noise.
- **No tone map, or one per step.** Tone-map the sum once; per-step mapping flattens the core.
- **Grain in the field.** It is upscaled from half resolution and blurs; add grain in a full-resolution layer above.
- **Color over alpha.** Premultiplied color above alpha is clamped by the output; keep `rgb ≤ a` as the sketch does.
- **Frame-rate-dependent motion.** Turn the volume by `c.time`, never by a per-frame increment.
- **Positions written as literal vectors.** The compiler reads `vec3(0.0, 0.0, -1.6)` as a hard-coded color and warns.
  Write positions as a scaled axis (`-1.6 * vec3(0.0, 0.0, 1.0)`) or from props.

## Combining

- Add a T2 bloom layer (`composite.mipBloom`) above: **볼류메트릭 빛**.
- Shift the hue along the ray with `color_hueRotate` for a prismatic burst.
- Use [`fbm`](fbm.md) (2D, once per pixel, outside the loop) to vary the density per pixel cheaply.
- Put [`polar-rays`](polar-rays.md) on top for light shafts leaving the core.

## Sources

- Nelson Max, "Optical Models for Direct Volume Rendering", IEEE TVCG 1995 (emission–absorption):
  https://doi.org/10.1109/2945.468400
- Inigo Quilez, "raymarching distance fields" (fixed-step marching, early exit): https://iquilezles.org/articles/raymarchingdf/
- Kenny Mitchell, "Volumetric Light Scattering as a Post-Process", GPU Gems 3 ch. 13 (the cheap screen-space
  alternative): https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process
