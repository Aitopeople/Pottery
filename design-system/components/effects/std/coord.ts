import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Coordinates: fitting content into the canvas, aspect-correct space, rotation, polar and planar perspective.
 * What each chunk is for, its ranges, cost and common mistakes: effects/std/REFERENCE.md in `@ptry/design-system`.
 */
export const coord = {
  /**
   * `coord_fit(uv, canvasAspect, contentAspect, mode)`: canvas uv → content uv for stretch, contain or cover.
   */
  "coord.fit": {
    deps: [],
    glsl: glsl`
const int COORD_FIT_STRETCH = 0;
const int COORD_FIT_CONTAIN = 1;
const int COORD_FIT_COVER = 2;

vec2 coord_fit(vec2 uv, float canvasAspect, float contentAspect, int mode) {
  if (mode == COORD_FIT_STRETCH) return uv;
  // s > 1: the canvas is wider than the content.
  float s = canvasAspect / contentAspect;
  bool widen = (mode == COORD_FIT_CONTAIN) == (s > 1.0);
  vec2 k = widen ? vec2(s, 1.0) : vec2(1.0, 1.0 / s);
  return (uv - 0.5) * k + 0.5;
}
`,
  },

  /** `coord_aspect(uv, aspect)`: centered coordinates whose short side spans −0.5…0.5, so circles stay round. */
  "coord.aspect": {
    deps: [],
    glsl: glsl`
vec2 coord_aspect(vec2 uv, float aspect) {
  return (uv - 0.5) * vec2(aspect, 1.0) / min(aspect, 1.0);
}

vec2 coord_aspectInverse(vec2 p, float aspect) {
  return p * min(aspect, 1.0) / vec2(aspect, 1.0) + 0.5;
}
`,
  },

  /** `coord_rot(a)`, `coord_rotate2(p, a)`: rotation by `a` radians, counter-clockwise with y up. */
  "coord.rotate2": {
    deps: [],
    glsl: glsl`
mat2 coord_rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, s, -s, c);
}

vec2 coord_rotate2(vec2 p, float a) {
  return coord_rot(a) * p;
}
`,
  },

  /** `coord_polar(p)` → (radius, angle in −π…π); `coord_cartesian(ra)` back. */
  "coord.polar": {
    deps: [],
    glsl: glsl`
vec2 coord_polar(vec2 p) {
  return vec2(length(p), atan(p.y, p.x));
}

vec2 coord_cartesian(vec2 ra) {
  return ra.x * vec2(cos(ra.y), sin(ra.y));
}
`,
  },

  /**
   * `coord_perspective(p, tilt, focal)`: the screen point `p` seen as a point on a plane tilted away by
   * `tilt` radians. Returns (plane x, plane y, depth); depth ≤ 0 is above the horizon.
   */
  "coord.perspective": {
    deps: [],
    glsl: glsl`
vec3 coord_perspective(vec2 p, float tilt, float focal) {
  float s = sin(tilt), k = cos(tilt);
  float den = focal * k - p.y * s;
  if (den <= 0.0) return vec3(0.0, 0.0, -1.0);
  float y = p.y * focal / den;
  float depth = (focal + y * s) / focal;
  return vec3(p.x * depth, y, depth);
}
`,
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
