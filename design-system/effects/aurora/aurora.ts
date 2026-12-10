import { defineEffect, layer } from "@/lib/effects";

/**
 * Aurora: three curtains of light hang from swooping hems, swayed by low-frequency simplex noise, streaked by a
 * shared, stretched simplex ray field and tinted along a ramp of the token colors that climbs toward the last
 * color at the top. In a dark theme they glow, combined like screen; in a light theme they are translucent ink
 * veils over the page instead. Spec: effect.md.
 */
export const aurora = defineEffect({
  name: "aurora",
  kind: "generator",
  tier: "T1",
  description: { en: "Curtains of light that sway across the top of a section", ko: "구획 위쪽을 흔들리며 가로지르는 빛의 커튼" },
  mood: ["dreamy", "night", "calm", "atmospheric"],
  props: {
    colors: { type: "colors", default: ["--color-graphic-3", "--color-graphic-2", "--color-graphic-1"], min: 2, max: 8 },
    amplitude: { type: "number", default: 0.5, range: [0, 1], step: 0.01, bindable: ["pointer", "scroll", "intro"] },
    softness: { type: "number", default: 0.35, range: [0, 1], step: 0.01 },
    height: { type: "number", default: 0.6, range: [0.1, 1], step: 0.01, bindable: ["scroll", "intro"] },
    reach: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    speed: { type: "number", default: 0.5, range: [0, 2], step: 0.01 },
  },
  uses: ["coord.aspect", "noise.simplex2", "color.oklab", "finish.tonemap"],
  glsl: /* glsl */ `
// Perlin's quintic fade 6t^5 - 15t^4 + 10t^3 ("Improving Noise", 2002), held to 0–1.
float fadeQuintic(float t) {
  float u = clamp(t, 0.0, 1.0);
  return u * u * u * (u * (u * 6.0 - 15.0) + 10.0);
}

// The ramp through the colors in OKLab: u = 0 is the first color, 1 the last.
vec3 rampAt(float u) {
  int n = max(p_colors_count, 1);
  float x = clamp(u, 0.0, 1.0) * float(n - 1);
  int i = int(floor(x));
  int j = min(i + 1, n - 1);
  return mix(p_colors[i].xyz, p_colors[j].xyz, x - float(i));
}

vec4 effect(Ctx c) {
  float t = c.time * p_speed + c.seed * 13.0;
  vec2 p = coord_aspect(c.uv, c.aspect);

  // Below the lowest a hem can reach (drift and sway at their extremes, the steepest slope, the soft edge) no
  // curtain covers anything: return before any noise, so the empty part of a hero costs almost nothing.
  float softEdge = mix(0.015, 0.3, p_softness);
  if (p.y < -0.06 - 0.05 * abs(p.x) - 0.4 * p_amplitude - softEdge) return vec4(0.0);

  // Low-frequency sway shared by the curtains, and the hem's slow drift: one simplex for both.
  float sway = noise_simplex2(vec2(p.x * 0.5, t * 0.08));
  float drift = 0.7 * sway + 0.3 * sin(p.x * 1.7 + t * 0.13 + 3.1);

  // A fine pointer lifts the hems nearby, as if reaching up into the light.
  float lift = 0.0;
  if (c.pointer.x >= 0.0) {
    float dx = (p.x - coord_aspect(c.pointer, c.aspect).x) / 0.24;
    lift = p_reach * 0.16 * exp(-dx * dx);
  }

  // Each curtain adds its coverage and where it sits on the ramp; the ramp is read and converted once, at the
  // coverage-weighted mean, so three curtains cost one color conversion.
  float uSum = 0.0;
  float aSum = 0.0;
  float clear = 1.0;
  float hue = sin(p.x * 1.1 + t * 0.09);
  float bend = 2.0 * sin(p.x * 3.7 + t * 0.2);
  // Rays: one simplex field stretched tall and shared by the curtains, so the rays are irregular and line up
  // where curtains overlap.
  float rayField = noise_simplex2(vec2(p.x * 13.0 + sway * 1.5, p.y * 0.9 - t * 0.12));
  // Bright and dim stretches: one sine and its cosine, phase-shifted per curtain below (sin(a + b) expanded).
  float flareS = sin(p.x * 1.0 + t * 0.15 + drift * 2.0);
  float flareC = cos(p.x * 1.0 + t * 0.15 + drift * 2.0);
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float x = p.x + 0.6 * p_amplitude * sway + 0.06 * fk;
    // The hem swoops: a broad noise drift, a slow wave of its own and a slope per curtain.
    float hem = -0.04 + 0.08 * fk + lift + 0.05 * (fk - 1.0) * p.x
      + p_amplitude * (0.3 * drift + 0.1 * sin(x * (1.1 + 0.4 * fk) + t * (0.3 - 0.22 * fk) + fk * 2.4));
    float h = p_height * (0.66 - 0.14 * fk) * (0.8 + 0.2 * drift * (1.0 - fk));
    float v = (p.y - hem) / h;

    // A soft lower edge (the softness), a bright band just above the hem, then the body fading upward.
    float below = smoothstep(-softEdge, 0.0, v * h);
    below *= step(v, 1.0);
    float body = below * (1.0 - fadeQuintic(v)) * (0.3 + 0.7 / (1.0 + 9.0 * max(v, 0.0)));
    // The shared ray field, with a fine sine of the curtain's own laid over it.
    float streak = smoothstep(-0.55, 0.85, rayField + 0.3 * sin(x * (47.0 + 13.0 * fk) + bend * 2.5 + fk * 7.0 - t * 0.4));
    // Bright and dim stretches along the curtain, as real auroras flare in patches.
    float patch_ = 0.3 + 0.7 * smoothstep(-0.4, 0.8, flareS * cos(fk * 2.0) + flareC * sin(fk * 2.0));
    float a = clamp(body * patch_ * (0.2 + 0.8 * streak) * (1.0 - 0.2 * fk), 0.0, 1.0);

    // Hue along the curtain, climbing to the last color toward the top.
    uSum += a * (0.32 + 0.32 * hue + 0.12 * fk + 0.6 * clamp(v, 0.0, 1.0));
    aSum += a;
    clear *= 1.0 - a;
  }
  float cover = 1.0 - clear;
  vec3 lab = rampAt(uSum / max(aSum, 1e-4));

  vec4 col;
  if (c.dark > 0.5) {
    // Light on dark: the token color pushed past 1 and tone mapped, so the hems burn bright and the body glows;
    // alpha stays under the light so it adds to the page rather than covering it.
    vec3 rgb = finish_tanh(color_oklabToLinear(lab) * cover * 3.2);
    col = vec4(rgb, max(rgb.r, max(rgb.g, rgb.b)) * 0.75);
  } else {
    // Ink on paper: a deeper, slightly richer version of the same color, with coverage as alpha.
    float ia = cover * 0.62;
    col = vec4(color_oklabToLinear(vec3(lab.x * 0.82, lab.yz * 1.15)) * ia, ia);
  }
  return col;
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 3000,
  reveal: "alpha",
  themes: { light: "ink" },
});

/** `<Aurora colors={[…]} />` inside `<EffectCanvas>` over a section; it draws nothing below its hems. */
export const Aurora = layer(aurora);
