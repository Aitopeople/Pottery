import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Signed distance functions and antialiasing. Exact 2D distances after Inigo Quilez, "2D distance
 * functions" (iquilezles.org/articles/distfunctions2d), written for Pottery. Negative is inside.
 * What each chunk is for, its ranges, cost and common mistakes: effects/std/REFERENCE.md in `@ptry/design-system`.
 */
export const sdf = {
  /** Signed distance to a circle centered at the origin. `float sdf_circle(vec2 p, float r)` */
  "sdf.circle": {
    deps: [],
    glsl: glsl`
float sdf_circle(vec2 p, float r) {
  return length(p) - r;
}
`,
  },

  /**
   * Signed distance to a ring (an annulus) of radius r and thickness width.
   * `float sdf_ring(vec2 p, float r, float width)`
   */
  "sdf.ring": {
    deps: [],
    glsl: glsl`
float sdf_ring(vec2 p, float r, float width) {
  return abs(length(p) - r) - 0.5 * width;
}
`,
  },

  /**
   * Signed distance to an arc with round caps. `float sdf_arc(vec2 p, float r, float width, float dir, float aperture)`
   */
  "sdf.arc": {
    deps: ["coord.rotate2"],
    glsl: glsl`
float sdf_arc(vec2 p, float r, float width, float dir, float aperture) {
  // Turn the arc's middle onto +y, then fold the left half onto the right.
  p = coord_rotate2(p, 1.57079633 - dir);
  p.x = abs(p.x);
  vec2 sc = vec2(sin(aperture), cos(aperture));
  float d = (sc.y * p.x > sc.x * p.y) ? length(p - sc * r) : abs(length(p) - r);
  return d - 0.5 * width;
}
`,
  },

  /** Exact signed distance to an axis-aligned rectangle. `float sdf_box(vec2 p, vec2 halfSize)` */
  "sdf.box": {
    deps: [],
    glsl: glsl`
float sdf_box(vec2 p, vec2 halfSize) {
  vec2 d = abs(p) - halfSize;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
`,
  },

  /**
   * Signed distance to a rectangle with rounded corners, one radius per corner in CSS order.
   * `float sdf_roundedBox(vec2 p, vec2 halfSize, vec4 radii)`,
   * `float sdf_roundedBox(vec2 p, vec2 halfSize, float radius)`
   */
  "sdf.roundedBox": {
    deps: [],
    glsl: glsl`
float sdf_roundedBox(vec2 p, vec2 halfSize, vec4 radii) {
  // radii follow CSS border-radius order: top-left, top-right, bottom-right, bottom-left (y up).
  vec2 side = p.x > 0.0 ? radii.yz : radii.xw;
  float r = p.y > 0.0 ? side.x : side.y;
  r = min(r, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - halfSize + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float sdf_roundedBox(vec2 p, vec2 halfSize, float radius) {
  return sdf_roundedBox(p, halfSize, vec4(radius));
}
`,
  },

  /**
   * Signed distance to a capsule (a thick segment with round ends); `sdf_segment` also returns where along the segment
   * the closest point is. `float sdf_capsule(vec2 p, vec2 a, vec2 b, float r)`,
   * `vec2 sdf_segment(vec2 p, vec2 a, vec2 b)`
   */
  "sdf.capsule": {
    deps: [],
    glsl: glsl`
vec2 sdf_segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-12), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}

float sdf_capsule(vec2 p, vec2 a, vec2 b, float r) {
  return sdf_segment(p, a, b).x - r;
}
`,
  },

  /**
   * Smooth minimum: a union of two distances that melts them together over a blend width k.
   * `float sdf_smin(float a, float b, float k)`, `vec2 sdf_smin2(float a, float b, float k)`
   */
  "sdf.smin": {
    deps: [],
    glsl: glsl`
vec2 sdf_smin2(float a, float b, float k) {
  // The two distances blend where they differ by less than 4k.
  float reach = 4.0 * k;
  float h = max(reach - abs(a - b), 0.0) / max(reach, 1e-12);
  float w = h * h;
  // Lowered by w·k: by k where a = b. Half of that would leave a crease there (slopes 0.75 and 0.25).
  return vec2(min(a, b) - w * k, a < b ? 0.5 * w : 1.0 - 0.5 * w);
}

float sdf_smin(float a, float b, float k) {
  return sdf_smin2(a, b, k).x;
}
`,
  },

  /**
   * Antialiased step: a one-pixel smooth edge at any scale, measured with `fwidth`.
   * `float sdf_aastep(float edge, float x)`, `float sdf_fill(float d)`, `float sdf_stroke(float d, float width)`,
   * `float sdf_fillPx(float dpx)`
   */
  "sdf.aastep": {
    deps: [],
    glsl: glsl`
float sdf_aastep(float edge, float x) {
  float w = max(0.5 * fwidth(x), 1e-6);
  return smoothstep(edge - w, edge + w, x);
}

float sdf_fill(float d) {
  return 1.0 - sdf_aastep(0.0, d);
}

float sdf_stroke(float d, float width) {
  return 1.0 - sdf_aastep(0.5 * width, abs(d));
}

float sdf_fillPx(float dpx) {
  return clamp(0.5 - dpx, 0.0, 1.0);
}
`,
  },

  /**
   * Distance to a trail through up to 16 points (a pointer's ring buffer, newest first), tapering from the head radius
   * to the tail radius.
   * `float sdf_capsuleTrail(vec2 p, vec2 points[16], int count, float headRadius, float tailRadius)`
   */
  "sdf.capsuleTrail": {
    deps: ["sdf.capsule"],
    glsl: glsl`
float sdf_capsuleTrail(vec2 p, vec2 points[16], int count, float headRadius, float tailRadius) {
  float d = 1e9;
  float segments = float(max(count - 1, 1));
  for (int i = 0; i < 15; i++) {
    if (i + 1 >= count) break;
    vec2 s = sdf_segment(p, points[i], points[i + 1]);
    float t = (float(i) + s.y) / segments;
    d = min(d, s.x - mix(headRadius, tailRadius, t));
  }
  return d;
}
`,
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
