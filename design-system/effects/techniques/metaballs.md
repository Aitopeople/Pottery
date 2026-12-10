# Metaballs

Blobs whose fields add up, so they melt together when they come close: lava lamps, gooey buttons, liquid drops.

## What it draws

Round shapes that merge and split smoothly as they move, with a crisp edge. In the
[look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) it is **메타볼** (metaballs), with a
`gradient-map` and the pointer as one more ball. The catalog's `metaballs` is built on it.

## The idea

Each ball contributes a field that is 1 at its center and falls smoothly to 0 at its radius:
`(1 − d²/r²)³`. Sum the fields of all balls and draw the shape where the sum crosses a threshold. Two balls far
apart each cross the threshold on their own circle; as they approach, their fields add in the gap, the gap crosses
the threshold, and a neck forms between them. The kernel reaches exactly 0 at the radius, so far balls cost
nothing visible and the sum stays bounded. The sum is not a distance, so the edge width varies; `sdf_aastep`
measures the field's own slope with `fwidth` and gives a one-pixel edge anyway. The balls move on the CPU once
per frame; the pointer can be one more ball.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "metaballs-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Merging blobs with the pointer as one more ball", ko: "포인터도 공 하나로 더해지는, 서로 녹아드는 방울" },
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-graphic-2"], min: 2, max: 2 },
    count: { type: "int", default: 5, range: [1, 7] },
    size: { type: "number", default: 0.17, range: [0.05, 0.3] },
    threshold: { type: "number", default: 0.4, range: [0.2, 0.6] },
    speed: { type: "number", default: 0.5, range: [0, 2] },
  },
  extra: { balls: { type: "vec3[]", size: 8 }, count: { type: "int" } },
  // Once per frame: ball centers (coord_aspect units) and radii; the pointer, when there is one, is the last ball.
  cpu: (props, frame) => {
    const balls = [];
    for (let i = 0; i < props.count; i++) {
      const t = frame.time * props.speed * (0.6 + 0.1 * i) + i * 1.7;
      balls.push([0.32 * Math.cos(t), 0.22 * Math.sin(t * 1.3 + i), props.size * (0.8 + 0.1 * (i % 3))]);
    }
    const [u, v] = frame.pointer;
    if (u >= 0) {
      const aspect = frame.res[0] / frame.res[1];
      const s = Math.max(aspect, 1 / aspect);
      balls.push([(u - 0.5) * (aspect >= 1 ? s : 1), (v - 0.5) * (aspect >= 1 ? 1 : s), props.size]);
    }
    return { balls, count: balls.length };
  },
  uses: ["coord.aspect", "pattern.metaball", "sdf.aastep", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float f = pattern_metaballs(p, x_balls, x_count);
  // A one-pixel edge at any scale: the field's own slope, measured with fwidth.
  float inside = sdf_aastep(p_threshold, f);
  // Shade by how deep inside the field is: the center of a merged blob takes the second color.
  vec3 lab = mix(p_colors[0].xyz, p_colors[1].xyz, smoothstep(p_threshold, p_threshold + 0.8, f));
  return vec4(color_oklabToLinear(lab) * inside, inside);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `count` | 1–7 | Balls in motion (one slot is kept for the pointer). 4–6 keeps the merges frequent. |
| `size` | 0.05–0.3 | Kernel radius in short-side units. The drawn circle is smaller: about `size · sqrt(1 − threshold^(1/3))`. |
| `threshold` | 0.2–0.6 | Where the edge is. Low values make fat, gooey blobs that merge early; high values small, separate ones. |
| `speed` | 0–2 | Travel speed in the `cpu` step. Above 1 merges look like collisions. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **7.3×**. `pattern.metaball`
is 5.2× for 6 balls (a dot and a cube each), the edge 1.3×. T1.

- The cost is linear in the ball count; 8 is the bound.
- Paper's metaballs reach 20 balls; do not: past 8 the uniform array and the loop grow, and the look does not
  change.

## Common mistakes

- **Thresholding with `step`.** The edge aliases (effect canvases have no MSAA). Use `sdf_aastep(threshold, f)`.
- **Treating the field as a distance.** A stroke drawn at a fixed field value has uneven width. For outlines of
  constant width, build real SDF circles and merge them with `sdf_smin` ([`sdf-ops`](sdf-ops.md)).
- **`fwidth` inside a branch.** `sdf_aastep` must run for every pixel; compute it first, branch after.
- **Moving balls in the shader.** Positions are the same for every pixel: compute them in `cpu`.
- **Frame-rate-dependent following.** If a ball chases the pointer with `pos += (target − pos) * 0.1` per frame,
  it is twice as fast at 60 fps as at 30. Use the runtime's smoothed pointer, or `1 − exp(−dt/τ)` with `frame.dt`.
- **Pointer coordinates in uv.** `frame.pointer` is uv (and −1 when there is none); convert it to the same units as
  the balls, as the sketch does.

## Combining

- Map the field through a token ramp (`color_ramp(f, …)`) instead of two colors for a gradient-mapped look
  ([`palettes`](palettes.md)).
- Use the shape as a mask for another layer (`id` + `mask`), e.g. noise inside the blobs.
- Add a rim light: `sdf_stroke` is not right for a field; use `inside - sdf_aastep(threshold + 0.1, f)`.
- A `warp` layer below (swirl) bends all blobs together.

## Sources

- Jim Blinn, "A Generalization of Algebraic Surface Drawing", ACM TOG 1982 (blobby objects):
  https://dl.acm.org/doi/10.1145/357306.357310
- Wyvill, McPheeters & Wyvill, "Data structure for soft objects", The Visual Computer 1986 (the bounded kernel
  family `(1 − d²/r²)³` belongs to): https://link.springer.com/article/10.1007/BF01900346
- Inigo Quilez, "smooth minimum" (the SDF alternative): https://iquilezles.org/articles/smin/
