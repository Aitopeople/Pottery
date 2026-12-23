import { defineEffect, layer } from "@/lib/effects";

/**
 * Aurora volume: a camera looks up at two folded curtains of light standing one behind the other. Each pixel's
 * ray climbs through the altitudes where an aurora glows and gathers light where it crosses a curtain: a winding
 * line on the ground stretched upward, so the curtains fold, overlap and shrink with distance. Steps are long
 * between curtains and short near them, and the light along each step is integrated exactly, so 20 steps leave
 * no bands. Rays finer than what the curtain's thickness spans average out, and a thin haze glows below the hems. In a light theme the same light is drawn as ink. Marching costs too much at full resolution, so this
 * is a T2 field; `aurora` is the T1 version, drawn flat. Spec: effect.md.
 */
export const auroraVolume = defineEffect({
  name: "aurora-volume",
  kind: "generator",
  tier: "T2",
  description: { en: "Folded curtains of light that stand in depth across a night sky", ko: "밤하늘에 깊이 있게 겹쳐 서는 접힌 빛의 커튼" },
  mood: ["dramatic", "night", "dreamy", "atmospheric"],
  timeInputs: ["speed"],
  props: {
    colors: { type: "colors", default: ["--color-glow-3", "--color-info", "--color-glow-1"], min: 1, max: 3 },
    height: { type: "number", default: 0.6, range: [0.1, 1], step: 0.01, bindable: ["scroll", "intro"] },
    folds: { type: "number", default: 0.7, range: [0, 1], step: 0.01, bindable: ["pointer", "scroll"] },
    rays: { type: "number", default: 0.6, range: [0, 1], step: 0.01, description: { en: "Contrast of the fine vertical rays", ko: "가는 세로 광선의 명암" } },
    brightness: { type: "number", default: 1, range: [0, 2], step: 0.01, bindable: ["scroll", "intro"] },
    haze: { type: "number", default: 0.2, range: [0, 1], step: 0.01 },
    speed: { type: "number", default: 0.5, range: [0, 2], step: 0.01 },
  },
  uses: ["noise.value2", "color.oklab", "finish.tonemap"],
  lit: true,
  glsl: /* glsl */ `
const int STEPS = 20;
// Altitudes: the hem of every curtain is at 1, and the light has faded out by 1 + TALL.
const float TALL = 1.25;

vec3 colorAt(int i) {
  return color_oklabToLinear(p_colors[min(i, max(p_colors_count, 1) - 1)].xyz);
}

// A sine made of parabolas: the folds need its shape, not its exact values, and the march calls it often.
vec4 wave(vec4 x) {
  x = fract(x * 0.1591549) * 2.0 - 1.0;
  return 4.0 * x * (abs(x) - 1.0);
}

float wave(float x) {
  x = fract(x * 0.1591549) * 2.0 - 1.0;
  return 4.0 * x * (abs(x) - 1.0);
}

// The ground at q: how far it is from the near and the far curtain (xy), and the place along them (z).
vec3 ground(vec2 q, float t, float bend) {
  // Shear the ground sideways, then bend each line across the view: together they fold a curtain over itself.
  float x = q.x + p_folds * wave(q.y * 2.1 + t * 0.17);
  vec4 b = wave(x * vec2(0.95, 2.2).xyxy + vec4(t * 0.19, 1.0 - t * 0.31, 2.4 + t * 0.23, 2.0 - t * 0.27));
  return vec3(q.y - vec2(2.7, 5.2) - bend * (b.xz + 0.44 * b.yw), x);
}

// A curtain's profile is (1 - u^2)^2 and ends at u = 1. Its integral from the middle to u (xy), and the integral
// of u times the profile (zw), which gives the middle of the light a step gathers.
vec4 gathered(vec2 u) {
  u = clamp(u, -1.0, 1.0);
  vec2 v = u * u;
  return vec4(u * (1.0 - v * (0.6666667 - 0.2 * v)), v * (0.5 - v * (0.5 - 0.1666667 * v)));
}

// How bright a curtain is along its length: slow patches, and fine rays. blur is how much of that length one ray
// sees through the curtain's thickness; rays finer than it average out, so a curtain seen at a slant is smooth.
float weave(float x, float blur, float t, float k) {
  float patches = 1.15 * smoothstep(0.32, 0.8, noise_value2(vec2(x * 0.9 - t * 0.11 + 9.0 * k, t * 0.09 + 3.0 * k)));
  vec2 seen = p_rays * 1.6 * exp(-blur * blur * vec2(170.0, 1370.0));
  float r = 0.5;
  if (seen.x > 0.01) r += seen.x * 0.6 * (noise_value2(vec2(x * 13.0 + t * 0.4, k * 5.0 + t * 0.25)) - 0.5);
  if (seen.y > 0.01) r += seen.y * 0.4 * (noise_value2(vec2(x * 37.0 - t * 0.7, 7.0 + k)) - 0.5);
  return patches * (0.25 + 1.9 * r * r);
}

// Light by altitude above the hem: a quick rise, a bright band and a long fall. xyz weigh the three colors.
vec3 profile(float a, float tall) {
  float e = max(a, 0.0) / tall;
  float fall = exp(-2.6 * e);
  float fast = fall * fall * fall;
  float ends = smoothstep(0.0, 0.05, a) * (1.0 - a) * (1.0 - a);
  return ends * vec3(1.7 * fast + 1.3 * fast * fast * fast, 4.6 * e * fall * fall, 2.4 * e * e * fall);
}

vec4 effect(Ctx c) {
  float t = c.time * p_speed + c.seed * 13.0;
  // On the ground, one unit of altitude moves the ray by run: a long way near the horizon, little overhead.
  float up = 0.06 + 0.74 * c.uv.y;
  vec2 run = vec2((c.uv.x - 0.5) * clamp(c.aspect, 0.8, 2.4), 1.0) / up;
  float pace = length(run);
  // March only where the curtains can be: between these two lines on the ground, below the top of the light.
  float bend = 0.2 + 0.56 * p_folds;
  float h = max(1.0, (2.55 - 1.44 * bend) / run.y);
  float top = min(1.0 + TALL, (5.35 + 1.44 * bend) / run.y);
  if (top <= h) return vec4(0.0);

  vec3 low = colorAt(0);
  vec3 mid = colorAt(1);
  vec3 high = colorAt(2);
  float tall = 0.06 + 1.55 * p_height;

  vec3 gathering = vec3(0.0);
  vec3 from = ground(run * h, t, bend);
  for (int i = 0; i < STEPS; i++) {
    // Long steps between curtains, short ones near them; never so short that the ray runs out of steps.
    float dh = clamp(min(abs(from.x), abs(from.y)) * 0.45, 0.16, 1.0) / pace;
    dh = min(max(dh, (top - h) / float(STEPS - i)), top - h);
    vec3 to = ground(run * (h + dh), t, bend);

    // The light of a curtain along this step, integrated exactly for a straight crossing of the profile
    // (1 - u^2)^2. Sampling it at points instead draws contour lines over the curtains.
    vec2 w = vec2(0.13 + 0.042 * run.y * h);
    vec2 span = to.xy - from.xy;
    span = mix(span, vec2(0.02) * w, lessThan(abs(span), 0.02 * w));
    vec2 u0 = from.xy / w;
    vec2 u1 = (from.xy + span) / w;
    vec4 sum = gathered(u1) - gathered(u0);
    vec2 g = sum.xy * w / span;
    // Where along the step the middle of that light is.
    vec2 f = clamp((sum.zw / mix(sum.xy, vec2(1.0), equal(sum.xy, vec2(0.0))) - u0) * w / span, 0.0, 1.0);

    vec2 blur = min(abs((to.z - from.z) * w / span) * 0.3, vec2(abs(to.z - from.z)));
    float dim = dh * (1.0 - 0.057 * run.y * h);
    for (int k = 0; k < 2; k++) {
      if (g[k] <= 0.0) continue;
      float glow = weave(mix(from.z, to.z, f[k]), blur[k] + run.y * h * 1.2 / c.res.y, k == 0 ? t : t * 0.8 + 4.0, float(k)) * (k == 0 ? 1.0 : 0.75);
      gathering += profile((h + dh * f[k] - 1.0) / TALL, tall) * (g[k] * glow * dim);
    }
    // A thin haze around both curtains, which shows below their hems as a glow on the sky behind.
    vec2 off = abs(0.5 * (from.xy + to.xy)) / w;
    float drift = 0.5 + 0.5 * wave(0.7 * (from.z + to.z) - t * 0.13);
    vec2 near = 1.0 / (1.0 + 0.22 * off);
    near *= near * near;
    float haze = 0.25 * p_haze * drift * drift * (near.x + 0.75 * near.y);
    gathering += profile((h + 0.5 * dh - 1.0) / TALL, tall) * (haze * dim);
    from = to;
    h += dh;
    if (h >= top - 1e-4) break;
  }
  vec3 light = low * gathering.x + mid * gathering.y + high * gathering.z;
  light *= 29.0 * p_brightness * smoothstep(0.0, 0.16, c.uv.y);

  if (c.dark > 0.5) {
    // Tone map the brightest channel so the color holds, then let the brightest folds run toward white.
    float peak = max(light.r, max(light.g, light.b));
    vec3 rgb = light * (finish_tanh(vec3(min(peak, 8.0))).x / max(peak, 1e-4));
    rgb += 0.35 * max(peak - 1.0, 0.0) / (1.0 + peak) * (1.0 - rgb);
    return vec4(rgb, max(rgb.r, max(rgb.g, rgb.b)));
  }
  // Ink: the light's own color, deepened, with how much light there is as coverage.
  float lum = dot(light, vec3(0.2126, 0.7152, 0.0722));
  float ink = 0.88 * (1.0 - exp(-lum * 4.2));
  return vec4(min(light / max(lum, 1e-4) * 0.3, vec3(1.0)) * ink, ink);
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 3000,
  reveal: "alpha",
  themes: { light: "ink" },
});

/** `<AuroraVolume colors={[…]} />` inside `<EffectCanvas>`: the one T2 layer of its viewport. */
export const AuroraVolume = layer(auroraVolume);
