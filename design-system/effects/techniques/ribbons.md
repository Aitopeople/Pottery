# Ribbons and curtains

Sine bands with a noisy hem: aurora curtains, flowing light ribbons, soft waves.

## What it draws

Bands of color that hang and sway: the aurora curtain behind a heading, a ribbon of light crossing a section,
layered waves at the foot of a hero. In the [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)
it is **오로라 커튼** (aurora curtain), where `cursor-light` pulls the hem up toward the pointer. The catalog's
`aurora` is built on it; [`curve-glow`](curve-glow.md) draws thin lines along the same curves.

## The idea

A ribbon is a soft band around the curve `y = y0 + amp · sin(freq · x + phase)`. Measuring the vertical distance
only makes the band thin where the curve is steep, so `pattern_ribbon` divides by the slope (a first-order
distance to the curve). A curtain is one-sided: bright just above the hem and fading upward, like light hanging
from a line. Two things make it look natural instead of mechanical: wobble `x` with slow, low-frequency noise
before the sine (an irregular hem), and stack a few curtains with different frequencies and speeds so they drift
against each other. Color changes along `x`, mixed in OKLab between tokens, so the hue shifts across the sky.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "ribbons-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Layered aurora curtains with a noisy hem", ko: "밑단이 흔들리는 겹 오로라 커튼" },
  props: {
    colors: { type: "colors", default: ["--color-graphic-1", "--color-info"], min: 2, max: 2 },
    height: { type: "number", default: 0.45, range: [0.1, 1] },
    intensity: { type: "number", default: 1.2, range: [0.2, 3] },
    speed: { type: "number", default: 0.5, range: [0, 2] },
  },
  uses: ["coord.aspect", "noise.simplex2", "pattern.ribbon", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // Slow, low-frequency noise on x: an irregular hem instead of a perfect sine.
  float wobble = 0.12 * noise_simplex2(vec2(p.x * 1.3, c.time * 0.15 + c.seed));
  float t = c.time * p_speed;
  float light = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    vec2 q = vec2(p.x + wobble * (1.0 + k), p.y);
    light += pattern_curtain(q, -0.2 + 0.08 * k, 0.06, 3.0 + k, t * (1.0 + 0.3 * k) + 2.1 * k, p_height) / (1.0 + k);
  }
  // Hue along x, mixed in OKLab between the two tokens.
  vec3 rgb = color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, smoothstep(-0.6, 0.6, p.x + wobble)));
  // Premultiplied color with coverage as alpha: it shows on a light page too.
  float a = clamp(light * p_intensity, 0.0, 1.0);
  return vec4(rgb * a, a);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `height` | 0.1–1 | How far the curtain rises above its hem, in short-side units. 0.3–0.6 is an aurora; 1 a tall veil. |
| `intensity` | 0.2–3 | Coverage gain. Above 2 the overlapping curtains clip to solid color. |
| `speed` | 0–2 | Phase speed of the waves. 0.3–0.8 drifts; above 1.5 it ripples. |
| amp, freq | 0.02–0.12, 2–8 | Wave height and count (constants in the sketch). Low freq and small amp look like light; high freq like water. |
| curtains | 2–4 | The loop count. Each one is a sin and a cos per pixel; more than 4 mostly adds cost. |
| wobble | 0.05–0.2 | Noise on x. 0 is a mechanical sine; above 0.25 the hem tears. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **7.7×**. One curtain or
ribbon is 1.4×; the simplex wobble is 2.9× and is shared by all curtains, so compute it once outside the loop.
Well inside T1.

- Keep the curtain count at 2–4; use a loop bounded at 8 with a `count` prop if it should vary.
- Do not use fbm for the wobble: one simplex octave is enough for a hem, and fbm costs four times as much.

## Common mistakes

- **Measuring vertical distance by hand.** `abs(p.y - curve)` makes the band thin on the slopes. The chunk divides
  by the slope; do not undo it.
- **Additive light on a light theme.** Adding light to a white page changes nothing: the aurora disappears.
  Return premultiplied color with coverage as alpha (as the sketch does), or use `themes: { light: "ink" }`.
  Keep `blend="add"`/`"screen"` for dark sections.
- **A hem that slides sideways.** Adding time to `p.x` scrolls the whole curtain. Animate `phase` and the noise's
  second axis instead.
- **Banding in the fade.** A long, faint fade over a dark sky bands; the output dither covers it as long as the
  layer stays in the folded shader. Do not round the coverage.
- **Clamping light before it is added up.** Sum the curtains first, clamp once.
- **Frame-rate-dependent pointer reach.** If the hem follows the pointer, use the runtime's smoothed pointer (or
  `1 - exp(-dt/τ)` in `cpu`), never a fixed fraction per frame.

## Combining

- Pull the hem toward the pointer: add `0.1 * exp(-8.0 * abs(p.x - pointerX))` to `y0` (pointer in `coord_aspect`
  units from `cpu`).
- Thin bright ribbons on top with [`curve-glow`](curve-glow.md), additive on dark themes.
- Color along x with an OKLCh mix or a ramp ([`palettes`](palettes.md)).
- Finish with `grain` and a `vignette` above the stack, once.

## Sources

- The Book of Shaders, "Shaping functions": https://thebookofshaders.com/05/
- Inigo Quilez, "distance estimation" (dividing by the gradient for a constant-width band):
  https://iquilezles.org/articles/distance/
- The Book of Shaders, "Noise" (value and simplex noise): https://thebookofshaders.com/11/
