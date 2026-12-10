# Repeated trigonometric warp

Coordinates bent again and again by sines of each other: silk, satin, liquid chrome, folded fabric.

## What it draws

Smooth, glossy folds that slide over each other like fabric or molten metal, with light catching on the
ridges. In the [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) it is the generator of
**실크·크롬** (silk and chrome). The catalog's `silk` is built on it.

## The idea

Start from a point and repeat a few times: push `x` by a sine of `y`, then `y` by a cosine of the new `x`, each
step at a higher frequency and a smaller amplitude. After four to six steps the plane is folded into long,
rounded creases. Read a sine of the result to get a height that rises and falls across the folds. The look comes
from shading that height like a surface: its slope gives a normal, and a light direction plus a rim term
(brighter at grazing angles, like Fresnel) make the folds look glossy. The slope is free here: the GPU already
computes the screen-space derivatives `dFdx`/`dFdy` of any value, so no extra warp evaluations are needed.
Divide by the derivative of the coordinates themselves, so the relief does not change with the canvas size.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "tri-warp-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Silk folds shaded with a derivative normal", ko: "도함수 법선으로 음영을 준 실크 주름" },
  props: {
    colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary"], min: 2, max: 2 },
    scale: { type: "number", default: 3, range: [1, 6] },
    detail: { type: "int", default: 5, range: [1, 8] },
    relief: { type: "number", default: 0.25, range: [0.05, 1] },
    sheen: { type: "number", default: 0.6, range: [0, 2] },
    speed: { type: "number", default: 0.3, range: [0, 1.5] },
  },
  uses: ["coord.aspect", "coord.rotate2", "pattern.triWarp", "finish.tonemap", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_rotate2(coord_aspect(c.uv, c.aspect), 0.4) * p_scale;
  vec2 q = pattern_triWarp(p, p_detail, c.time * p_speed);
  float h = 0.5 + 0.5 * sin(q.x + q.y);
  // Slope from screen-space derivatives, per unit of p, so the relief does not depend on the canvas size.
  float unit = length(vec2(dFdx(p.x), dFdy(p.x)));
  vec2 slope = vec2(dFdx(h), dFdy(h)) / max(unit, 1e-6);
  vec3 n = normalize(vec3(-slope * p_relief, 1.0));
  float diffuse = clamp(dot(n, normalize(vec3(-0.4, 0.5, 0.8))), 0.0, 1.0);
  // Brighter where the surface turns away from the viewer: a Fresnel-like rim.
  float rim = pow(1.0 - n.z, 2.0);
  vec3 base = color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, h));
  vec3 rgb = base * (0.3 + 0.7 * diffuse) + rim * p_sheen;
  return vec4(finish_aces(rgb), 1.0);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `scale` | 1–6 | Fold size. 2–4 is silk; 6 crumpled foil. |
| `detail` | 1–8 | Warp steps. 1–2 gentle waves, 4–6 silk, 8 busy. Each step changes the shape, not only the fineness. |
| `relief` | 0.05–1 | Height of the shading. Low is satin; high is deep folds with dark valleys. |
| `sheen` | 0–2 | Rim highlight. 0 is matte fabric; 0.5–1 silk; 1.5+ chrome (pair with a cool palette). |
| `speed` | 0–1.5 | Flow of the folds. 0.2–0.4 reads as cloth in a breeze. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **7.1×**. `pattern.triWarp`
is 4.6× at 6 steps (a sin and a cos per step); the derivative normal costs almost nothing. T1.

- Fewer steps cost linearly less; 4 is usually enough.
- A finite-difference normal (three warp evaluations) would triple the cost: the derivative trick avoids it.
- The catalog's `silk` adds a studio ramp and stays T1 (about 10× at full resolution). It has no bloom of its
  own: a `bloom` layer on top is where a T2 cost comes from, not the warp.

## Common mistakes

- **A large scale.** With `p` beyond about ±10 the high steps alias into noise and shimmer. Lower `detail` or the
  scale.
- **Derivatives in a branch.** `dFdx` is undefined in non-uniform control flow; compute it before any branch.
- **Relief that depends on resolution.** Using `dFdx(h)` without dividing by the coordinates' own derivative makes
  the folds flatter on bigger canvases. Divide as the sketch does.
- **Blocky normals.** Screen-space derivatives are taken over 2×2 pixel quads; on very sharp folds the shading looks
  faceted. Lower `detail` or `relief`, or use a finite difference in a T2 field.
- **Skipping the tone map.** Diffuse plus rim exceeds 1 on the ridges; clamping makes flat white patches. Tone-map
  once (`finish_aces`).
- **Light theme.** The sketch is an opaque surface, so it works on both themes, but a dark base token on a light page
  is a heavy block: choose tokens that are light in light themes.

## Combining

- Add a T2 bloom layer (`composite.mipBloom`) and a `tone` layer for **실크·크롬**.
- Color the height with a cosine palette ([`palettes`](palettes.md)) for oil-slick iridescence.
- Mask it with a shape ([`sdf-ops`](sdf-ops.md)) for a satin-filled logo.
- Slow the speed with scroll (`speed` bound to `scroll`) so the cloth settles as the page scrolls.

## Sources

- The Book of Shaders, "Shaping functions": https://thebookofshaders.com/05/
- Inigo Quilez, "Domain Warping" (the same idea with noise instead of sines): https://iquilezles.org/articles/warp/
- Christophe Schlick, "An Inexpensive BRDF Model for Physically-based Rendering", 1994 (the Fresnel
  approximation): https://doi.org/10.1111/1467-8659.1330233
- Krzysztof Narkowicz, "ACES Filmic Tone Mapping Curve": https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/
