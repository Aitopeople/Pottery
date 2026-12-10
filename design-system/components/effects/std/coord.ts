import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/** Coordinates: fitting content into the canvas, aspect-correct space, rotation, polar and planar perspective. */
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
    doc: {
      summary: {
        en: "Maps canvas uv to the uv of content with its own aspect ratio (an image, a field), stretched, contained or covering.",
        ko: "캔버스 uv를 종횡비가 다른 콘텐츠(이미지, 필드)의 uv로 바꾼다. 늘이기, 맞추기(contain), 채우기(cover) 중 하나로.",
      },
      signatures: [
        "const int COORD_FIT_STRETCH = 0, COORD_FIT_CONTAIN = 1, COORD_FIT_COVER = 2",
        "vec2 coord_fit(vec2 uv, float canvasAspect, float contentAspect, int mode)",
      ],
      params: [
        { name: "uv", range: "0–1", text: { en: "Canvas uv, usually `c.uv`.", ko: "캔버스 uv. 보통 `c.uv`." } },
        { name: "canvasAspect", range: "> 0", text: { en: "Width / height of the canvas (`c.aspect`).", ko: "캔버스의 너비/높이(`c.aspect`)." } },
        { name: "contentAspect", range: "> 0", text: { en: "Width / height of the content.", ko: "콘텐츠의 너비/높이." } },
        { name: "mode", range: "0, 1, 2", text: { en: "`COORD_FIT_STRETCH`, `COORD_FIT_CONTAIN` or `COORD_FIT_COVER`.", ko: "`COORD_FIT_STRETCH`, `COORD_FIT_CONTAIN`, `COORD_FIT_COVER` 중 하나." } },
      ],
      returns: {
        range: "0–1 inside the content; outside it under contain",
        text: { en: "Content uv, centered. Under contain, test `all(greaterThanEqual(q, vec2(0))) && all(lessThanEqual(q, vec2(1)))` before sampling.", ko: "가운데를 맞춘 콘텐츠 uv. contain에서는 샘플하기 전에 0–1 안에 있는지 확인한다." },
      },
      ops: { en: "A division and a multiply-add", ko: "나눗셈 1회와 곱셈·덧셈" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 q = coord_fit(c.uv, c.aspect, 1.0, COORD_FIT_COVER);
vec2 g = step(0.5, fract(q * 8.0));
return vec4(vec3(abs(g.x - g.y)), 1.0);`,
      },
      mistakes: [
        { en: "Swapping the two aspects: the content then shrinks when it should grow.", ko: "두 종횡비를 뒤바꾸면 커져야 할 콘텐츠가 오히려 줄어든다." },
        { en: "Sampling outside 0–1 under contain and getting smeared edge texels.", ko: "contain에서 0–1 밖을 그대로 샘플해 가장자리 텍셀이 번진다." },
      ],
    },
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
    doc: {
      summary: {
        en: "Centered, aspect-correct coordinates: the short side of the canvas spans −0.5 to 0.5 and one unit is the same length on both axes.",
        ko: "가운데가 원점이고 종횡비를 보정한 좌표. 캔버스의 짧은 변이 −0.5에서 0.5까지이고, 두 축의 단위 길이가 같다.",
      },
      signatures: ["vec2 coord_aspect(vec2 uv, float aspect)", "vec2 coord_aspectInverse(vec2 p, float aspect)"],
      params: [
        { name: "uv", range: "0–1", text: { en: "Canvas uv.", ko: "캔버스 uv." } },
        { name: "aspect", range: "> 0", text: { en: "`c.aspect`.", ko: "`c.aspect`." } },
      ],
      returns: {
        range: "short side −0.5…0.5, long side wider",
        text: { en: "A point where `length(p) = 0.5` touches the short edges.", ko: "`length(p) = 0.5`인 원이 짧은 변에 닿는 좌표." },
      },
      ops: { en: "A multiply-add", ko: "곱셈·덧셈" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
float d = length(p);
return vec4(vec3(1.0 - smoothstep(0.4, 0.42, d)), 1.0);`,
      },
      mistakes: [
        { en: "Using `c.uv - 0.5` for circles: they turn into ellipses on any non-square canvas.", ko: "원을 `c.uv - 0.5`로 그리면 정사각형이 아닌 캔버스에서 타원이 된다." },
        { en: "Mixing `p` with `c.uv` in one formula: they are different units.", ko: "`p`와 `c.uv`를 한 식에 섞는다. 단위가 다르다." },
      ],
    },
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
    doc: {
      summary: { en: "Rotates a 2D point about the origin, counter-clockwise (y up).", ko: "2D 점을 원점 기준으로 반시계 방향(y 위쪽)으로 돌린다." },
      signatures: ["mat2 coord_rot(float a)", "vec2 coord_rotate2(vec2 p, float a)"],
      params: [
        { name: "p", range: "any", text: { en: "A point, usually centered (`coord_aspect`).", ko: "점. 보통 가운데가 원점인 좌표(`coord_aspect`)." } },
        { name: "a", range: "radians", text: { en: "Angle; positive turns counter-clockwise.", ko: "각도. 양수면 반시계 방향." } },
      ],
      returns: { range: "same length as p", text: { en: "The rotated point.", ko: "돌린 점." } },
      ops: { en: "One sin and one cos", ko: "sin 1회, cos 1회" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_rotate2(coord_aspect(c.uv, c.aspect), c.time * 0.3);
return vec4(vec3(step(0.0, p.x) * step(0.0, p.y)), 1.0);`,
      },
      mistakes: [
        { en: "Rotating `c.uv` directly: it turns about the bottom-left corner, not the center.", ko: "`c.uv`를 바로 돌리면 가운데가 아니라 왼쪽 아래 모서리를 중심으로 돈다." },
        { en: "Building `coord_rot` inside a loop with a constant angle: hoist it out.", ko: "각도가 상수인데 루프 안에서 `coord_rot`를 만든다. 루프 밖으로 뺀다." },
      ],
    },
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
    doc: {
      summary: { en: "Converts a centered point to polar (radius, angle) and back.", ko: "가운데가 원점인 점을 극좌표(반지름, 각도)로 바꾸고 되돌린다." },
      signatures: ["vec2 coord_polar(vec2 p)", "vec2 coord_cartesian(vec2 ra)"],
      params: [{ name: "p", range: "any", text: { en: "A centered point.", ko: "가운데가 원점인 점." } }],
      returns: {
        range: "x ≥ 0; y in −π…π",
        text: { en: "Radius and angle. The angle jumps from π to −π on the negative x axis.", ko: "반지름과 각도. 각도는 음의 x축에서 π에서 −π로 건너뛴다." },
      },
      ops: { en: "One length and one atan", ko: "length 1회, atan 1회" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 ra = coord_polar(coord_aspect(c.uv, c.aspect));
float spokes = 0.5 + 0.5 * cos(ra.y * 12.0);
return vec4(vec3(spokes * (1.0 - smoothstep(0.0, 0.5, ra.x))), 1.0);`,
      },
      mistakes: [
        { en: "Multiplying the angle by a non-integer: the pattern gets a seam on the negative x axis.", ko: "각도에 정수가 아닌 수를 곱하면 음의 x축에 이음매가 생긴다." },
        { en: "Feeding the angle to a noise function: the seam shows up as a hard line; use `cos`/`sin` of the angle instead.", ko: "각도를 노이즈에 바로 넣으면 이음매가 선으로 보인다. 각도의 `cos`/`sin`을 넣는다." },
      ],
    },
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
    doc: {
      summary: {
        en: "Planar perspective (a homography): treats the screen point as a ray and returns where it meets a plane tilted away from the viewer, for floors, receding grids and 3D-looking waves.",
        ko: "평면 원근(호모그래피). 화면의 점을 시선으로 보고, 뒤로 기울어진 평면과 만나는 점을 돌려준다. 바닥, 멀어지는 격자, 입체처럼 보이는 물결에 쓴다.",
      },
      signatures: ["vec3 coord_perspective(vec2 p, float tilt, float focal)"],
      params: [
        { name: "p", range: "centered", text: { en: "A centered point (`coord_aspect`); the horizon is above the center.", ko: "가운데가 원점인 점(`coord_aspect`). 지평선은 가운데보다 위에 있다." } },
        { name: "tilt", range: "0–1.5 rad", text: { en: "0 faces the viewer; larger tilts lean the plane back.", ko: "0이면 정면, 클수록 평면이 뒤로 눕는다." } },
        { name: "focal", range: "0.5–3", text: { en: "Distance to the screen in the units of `p`; smaller is a wider lens.", ko: "`p` 단위로 잰 화면까지의 거리. 작을수록 광각이다." } },
      ],
      returns: {
        range: "xy any; z > 0 in front, −1 above the horizon",
        text: { en: "Plane coordinates and the depth factor (1 at the center, growing toward the horizon). Fade by depth to hide the far aliasing.", ko: "평면 좌표와 깊이 계수(가운데 1, 지평선으로 갈수록 커짐). 깊이로 흐리게 해 먼 쪽의 앨리어싱을 가린다." },
      },
      ops: { en: "One sin, one cos, one division", ko: "sin 1회, cos 1회, 나눗셈 1회" },
      example: {
        kind: "generator",
        glsl: glsl`vec3 q = coord_perspective(coord_aspect(c.uv, c.aspect), 1.1, 1.2);
if (q.z <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
vec2 g = abs(fract(q.xy * 4.0 + vec2(0.0, c.time)) - 0.5);
float line = 1.0 - smoothstep(0.0, 0.06 * q.z, min(g.x, g.y));
return vec4(vec3(line / q.z), 1.0);`,
      },
      mistakes: [
        { en: "Ignoring `z <= 0`: the sky shows a mirrored, inverted copy of the plane.", ko: "`z <= 0`을 무시하면 하늘에 평면이 뒤집혀 비친다." },
        { en: "Drawing fine lines without fading by depth: they shimmer near the horizon.", ko: "깊이로 흐리게 하지 않고 가는 선을 그리면 지평선 근처가 반짝인다." },
      ],
    },
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
