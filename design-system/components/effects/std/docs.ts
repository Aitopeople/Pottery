import { COSTS } from "./costs";
import { glsl } from "./glsl";
import type { ChunkId } from "./index";

/** A sentence in both languages the docs are written in. */
export interface Text {
  en: string;
  ko: string;
}

/** The layer kind an example is written as, so tests and the cost probe can wrap it in a shader. */
export type ExampleKind = "generator" | "pointwise" | "gather" | "shape";

/** A chunk's documentation except its measured cost, as it is written below. */
interface WrittenDoc {
  summary: Text;
  /** GLSL prototypes of what the chunk declares for callers, one per function or constant. */
  signatures: string[];
  params: { name: string; range: string; text: Text }[];
  returns: { range: string; text: Text };
  /** What the cost is made of, e.g. "4 hashes and a quintic blend". */
  ops: Text;
  /**
   * The body of `effect` for `kind`. Tests compile and render every example, and the cost probe
   * measures it, so it shows typical arguments. Other chunks it calls are found by their names.
   */
  example: { kind: ExampleKind; glsl: string };
  mistakes: Text[];
  /** A rule about where the chunk may run, e.g. "T2 fields only". */
  tier?: Text;
  /** Where the technique comes from, and the license of anything taken. */
  credit?: string;
}

/** What `REFERENCE.md` is generated from. */
export interface ChunkDoc extends Omit<WrittenDoc, "ops"> {
  cost: {
    /** What the cost is made of. */
    ops: Text;
    /** Mean ms per frame of `example` on SwiftShader at 1280×720 (see `costs.ts`). */
    ms: number;
    /** `ms` divided by a flat gradient's in the same run (= 1). */
    relative: number;
  };
}

/**
 * The standard chunks' documentation, which `REFERENCE.md` and `REFERENCE.ko.md` are generated from. Kept apart from
 * the shaders, and out of what `pottery add` installs: the runtime never reads it, and beside them every visitor
 * would download it.
 */
const WRITTEN: Record<ChunkId, WrittenDoc> = {
  "coord.fit": {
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

  "coord.aspect": {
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

  "coord.rotate2": {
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

  "coord.polar": {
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

  "coord.perspective": {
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

  "noise.hash": {
    summary: {
      en: "Integer PCG hashes: the same input always gives the same uniform random number, on every GPU, at any coordinate size. The base of every other noise.",
      ko: "정수 PCG 해시. 같은 입력이면 어느 GPU에서든, 좌표가 아무리 커도 같은 균등 난수를 낸다. 다른 노이즈는 모두 이것 위에 있다.",
    },
    signatures: [
      "float noise_hash11(int p) / (float p)",
      "float noise_hash21(ivec2 p) / (vec2 p)",
      "vec2 noise_hash22(ivec2 p) / (vec2 p)",
      "vec3 noise_hash33(ivec3 p)",
      "uint noise_pcg(uint v); uvec2 noise_pcg2d(uvec2 v); uvec3 noise_pcg3d(uvec3 v)",
    ],
    params: [
      {
        name: "p",
        range: "any",
        text: {
          en: "Integer overloads hash a lattice cell: pass `ivec2(floor(x))`. Float overloads hash the exact bits, so 0.5 and 0.50001 are unrelated: use them for seeds and ids, not for continuous coordinates.",
          ko: "정수 오버로드는 격자 칸을 해시한다. `ivec2(floor(x))`를 넘긴다. 실수 오버로드는 비트를 그대로 해시하므로 0.5와 0.50001은 전혀 다른 값이 된다. 연속 좌표가 아니라 시드와 id에 쓴다.",
        },
      },
    ],
    returns: { range: "[0, 1)", text: { en: "Uniform random numbers, 24 bits each.", ko: "균등 분포 난수. 성분마다 24비트." } },
    ops: { en: "4–8 integer multiply-adds and shifts", ko: "정수 곱셈·덧셈과 시프트 4–8회" },
    example: {
      kind: "generator",
      glsl: glsl`ivec2 cell = ivec2(floor(c.px / 8.0));
vec2 h = noise_hash22(cell + ivec2(int(c.seed)));
return vec4(h, noise_hash11(int(c.seed)), 1.0);`,
    },
    mistakes: [
      { en: "Writing `fract(sin(dot(p, k)) * 43758.5)` instead: the compiler rejects it, and it bands on mobile GPUs.", ko: "`fract(sin(dot(p, k)) * 43758.5)`를 쓴다. 컴파일러가 거부하고, 모바일 GPU에서 무늬가 깨진다." },
      { en: "Hashing a continuous float (`noise_hash21(c.uv)`): every pixel gets unrelated noise that flickers with the canvas size. Hash `floor` of the coordinate.", ko: "연속 실수(`noise_hash21(c.uv)`)를 해시한다. 픽셀마다 무관한 값이 나오고 캔버스 크기가 바뀌면 깜박인다. 좌표의 `floor`를 해시한다." },
      { en: "Forgetting the seed: two canvases of the same effect then look identical. Add `int(c.seed)` to the cell.", ko: "시드를 빼먹으면 같은 효과의 두 캔버스가 똑같아진다. 칸에 `int(c.seed)`를 더한다." },
    ],
    credit: "PCG hash after Jarzynski & Olano, JCGT 9(3) 2020 (pcg, pcg2d, pcg3d); constants from M. O'Neill's PCG, Apache-2.0.",
  },

  "noise.ign": {
    summary: {
      en: "Interleaved gradient noise: a per-pixel threshold with no visible clumps, for dither and for jittering sample positions.",
      ko: "인터리브드 그라디언트 노이즈. 뭉침이 보이지 않는 픽셀 단위 임곗값으로, 디더와 샘플 위치 흔들기에 쓴다.",
    },
    signatures: ["float noise_ign(vec2 px)"],
    params: [{ name: "px", range: "pixels", text: { en: "Device pixel coordinates: `gl_FragCoord.xy`.", ko: "장치 픽셀 좌표. `gl_FragCoord.xy`." } }],
    returns: { range: "[0, 1)", text: { en: "A threshold that differs between neighbouring pixels.", ko: "이웃 픽셀끼리 다른 임곗값." } },
    ops: { en: "One dot and two fract", ko: "dot 1회, fract 2회" },
    example: {
      kind: "generator",
      glsl: glsl`float t = noise_ign(gl_FragCoord.xy);
return vec4(vec3(step(t, c.uv.x)), 1.0);`,
    },
    mistakes: [
      { en: "Passing uv or CSS px: the pattern then scales with the canvas and stops being per pixel.", ko: "uv나 CSS px를 넘기면 패턴이 캔버스와 함께 커져 픽셀 단위가 아니게 된다." },
      { en: "Using it as a texture: it is a regular pattern meant to be quantized away, not a look.", ko: "질감으로 쓴다. 양자화로 사라지라고 만든 규칙 패턴이지 보이는 무늬가 아니다." },
    ],
    credit: "Jorge Jimenez, \"Next Generation Post Processing in Call of Duty: Advanced Warfare\", SIGGRAPH 2014 (the published constants).",
  },

  "noise.value2": {
    summary: {
      en: "2D value noise with a quintic blend: the cheapest smooth noise, and what `noise_fbm` sums.",
      ko: "5차 보간 2D value noise. 가장 싼 부드러운 노이즈이고, `noise_fbm`이 더하는 노이즈다.",
    },
    signatures: ["float noise_value2(vec2 p)"],
    params: [{ name: "p", range: "any", text: { en: "Noise space: one unit is one lattice cell. `c.px / 80.0` gives 80 px features.", ko: "노이즈 공간. 1이 격자 한 칸이다. `c.px / 80.0`이면 80px 크기의 무늬가 된다." } }],
    returns: { range: "0–1", text: { en: "Smooth noise, mean 0.5.", ko: "부드러운 노이즈. 평균 0.5." } },
    ops: { en: "4 hashes and a quintic blend", ko: "해시 4회와 5차 보간" },
    example: {
      kind: "generator",
      glsl: glsl`float n = noise_value2(coord_aspect(c.uv, c.aspect) * 6.0 + vec2(c.time * 0.2, c.seed));
return vec4(vec3(n), 1.0);`,
    },
    mistakes: [
      { en: "Expecting −1…1: value noise is 0–1. Center it with `n * 2.0 - 1.0` before using it as an offset.", ko: "−1…1이라고 생각한다. value noise는 0–1이다. 오프셋으로 쓰려면 `n * 2.0 - 1.0`으로 가운데를 맞춘다." },
      { en: "Feeding `c.uv` without a scale: the whole canvas is less than one cell and looks flat.", ko: "`c.uv`를 배율 없이 넣으면 캔버스 전체가 한 칸보다 작아 밋밋해 보인다." },
    ],
    credit: "Value noise (random values on an integer lattice, interpolated) with the quintic fade of Ken Perlin, \"Improving Noise\", SIGGRAPH 2002; the construction is the textbook one, as in The Book of Shaders, ch. 11.",
  },

  "noise.simplex2": {
    summary: {
      en: "2D simplex noise: smoother and less grid-aligned than value noise, for flowing shapes and ribbons.",
      ko: "2D simplex 노이즈. value noise보다 매끄럽고 격자 방향이 덜 보여, 흐르는 형태와 리본에 쓴다.",
    },
    signatures: ["float noise_simplex2(vec2 p)"],
    params: [{ name: "p", range: "any", text: { en: "Noise space; features are about one unit across.", ko: "노이즈 공간. 무늬 하나가 약 1 크기다." } }],
    returns: { range: "−1…1", text: { en: "Signed noise, mean 0.", ko: "부호 있는 노이즈. 평균 0." } },
    ops: { en: "3 hashes, 3 corner falloffs", ko: "해시 3회, 꼭짓점 감쇠 3회" },
    example: {
      kind: "generator",
      glsl: glsl`float n = noise_simplex2(coord_aspect(c.uv, c.aspect) * 4.0 + vec2(0.0, c.time * 0.3));
return vec4(vec3(n * 0.5 + 0.5), 1.0);`,
    },
    mistakes: [
      { en: "Using it as 0–1: half the values are negative. Remap with `n * 0.5 + 0.5` for a color.", ko: "0–1로 쓴다. 값의 절반이 음수다. 색으로 쓰려면 `n * 0.5 + 0.5`로 옮긴다." },
      { en: "Animating by adding time to both axes: the field slides diagonally. Offset one axis, or use `noise_perlin3` with time as z.", ko: "시간을 두 축에 다 더하면 무늬가 대각선으로 미끄러진다. 한 축만 옮기거나, 시간을 z로 넣는 `noise_perlin3`를 쓴다." },
    ],
    credit: "Simplex lattice after Ken Perlin (2001) as explained in Stefan Gustavson, \"Simplex noise demystified\" (2005); written for Pottery with PCG gradients, no permutation table.",
  },

  "noise.perlin3": {
    summary: {
      en: "3D gradient (Perlin) noise. Use the third axis for time, so a 2D field evolves in place instead of sliding.",
      ko: "3D 그라디언트(Perlin) 노이즈. 세 번째 축을 시간으로 쓰면 2D 무늬가 미끄러지지 않고 제자리에서 변한다.",
    },
    signatures: ["float noise_perlin3(vec3 p)"],
    params: [{ name: "p", range: "any", text: { en: "Noise space; `vec3(xy * scale, time * speed)`.", ko: "노이즈 공간. `vec3(xy * 배율, time * 속도)`." } }],
    returns: { range: "about −1…1", text: { en: "Signed noise, mean 0; values beyond ±0.9 are rare.", ko: "부호 있는 노이즈, 평균 0. ±0.9를 넘는 값은 드물다." } },
    ops: { en: "8 hashes and a trilinear quintic blend", ko: "해시 8회와 3축 5차 보간" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect) * 5.0;
float n = noise_perlin3(vec3(p, c.time * 0.25 + c.seed));
return vec4(vec3(n * 0.5 + 0.5), 1.0);`,
    },
    mistakes: [
      { en: "Sampling at integer z every frame: the noise is 0 on every lattice point, so whole frames go flat. Offset z by a fraction.", ko: "z를 정수로만 샘플한다. 격자점에서는 값이 0이라 프레임 전체가 밋밋해진다. z에 소수를 더한다." },
      { en: "Reaching for it in 2D: `noise_simplex2` is cheaper when nothing evolves in place.", ko: "2D에 쓴다. 제자리 변화가 필요 없으면 `noise_simplex2`가 더 싸다." },
    ],
    credit: "Gradient noise after Ken Perlin, \"Improving Noise\" (SIGGRAPH 2002): quintic fade and the 12 cube-edge gradients; written for Pottery with PCG hashing.",
  },

  "noise.fbm": {
    summary: {
      en: "Fractal sum of value noise: each octave doubles the frequency, scales the amplitude by `gain` and rotates the domain, so no grid lines line up. Clouds, smoke, terrain.",
      ko: "value noise의 프랙탈 합. 옥타브마다 주파수를 두 배로, 진폭은 `gain`배로 하고 좌표를 돌려 격자선이 겹치지 않는다. 구름, 연기, 지형.",
    },
    signatures: ["float noise_fbm(vec2 p, int octaves)", "float noise_fbm(vec2 p, int octaves, float gain)"],
    params: [
      { name: "p", range: "any", text: { en: "Noise space of the first octave.", ko: "첫 옥타브의 노이즈 공간." } },
      { name: "octaves", range: "1–5", text: { en: "Octave count; the loop is bounded at 5. Budget: 5, or 3 on a coarse pointer.", ko: "옥타브 수. 루프 상한은 5다. 예산은 5, coarse 포인터에서는 3." } },
      { name: "gain", range: "0.3–0.7", text: { en: "Amplitude kept per octave; 0.5 by default. Higher is rougher.", ko: "옥타브마다 남기는 진폭. 기본 0.5. 클수록 거칠다." } },
    ],
    returns: { range: "0–1", text: { en: "Normalized by the amplitude sum, mean 0.5, mostly 0.2–0.8.", ko: "진폭 합으로 정규화. 평균 0.5, 대부분 0.2–0.8." } },
    ops: { en: "`octaves` value-noise calls", ko: "value noise `octaves`회" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect) * 3.0;
float n = noise_fbm(p + vec2(c.time * 0.1, c.seed), 5);
return vec4(vec3(n), 1.0);`,
    },
    mistakes: [
      { en: "Asking for more than 5 octaves: the loop stops at 5, and details smaller than a pixel only add shimmer.", ko: "5옥타브보다 많이 요청한다. 루프는 5에서 멈추고, 픽셀보다 작은 디테일은 반짝임만 늘린다." },
      { en: "Expecting full 0–1 contrast: the sum clusters near 0.5. Stretch it with `smoothstep(0.3, 0.7, n)`.", ko: "0–1 전체 대비를 기대한다. 합은 0.5 근처에 모인다. `smoothstep(0.3, 0.7, n)`으로 늘린다." },
      { en: "Calling it more than three times per pixel at full resolution: that is a domain warp; use `noise_warp1`, or `noise_warp2` in a T2 field.", ko: "전체 해상도에서 픽셀마다 세 번 넘게 부른다. 그건 도메인 워프다. `noise_warp1`을 쓰거나 T2 필드에서 `noise_warp2`를 쓴다." },
    ],
    credit: "fBM with per-octave rotation and detuned lacunarity after Inigo Quilez, \"fBM\" (iquilezles.org/articles/fbm); the rotation is a 3-4-5 triangle.",
  },

  "noise.warp1": {
    summary: {
      en: "One level of domain warping, f(p + amount·q(p)): fbm pushed around by two more fbm fields. Marbled, liquid shapes; 3 fbm calls.",
      ko: "1단 도메인 워프 f(p + amount·q(p)). fbm 두 개가 만든 흐름으로 fbm을 밀어낸다. 마블, 액체 같은 형태. fbm 3회.",
    },
    signatures: ["float noise_warp1(vec2 p, float amount, int octaves)", "float noise_warp1(vec2 p, float amount, int octaves, out vec2 q)"],
    params: [
      { name: "p", range: "any", text: { en: "Noise space.", ko: "노이즈 공간." } },
      { name: "amount", range: "0–4", text: { en: "How far the field is pushed, in noise units; 1–2 reads as liquid.", ko: "밀어내는 거리(노이즈 단위). 1–2면 액체처럼 보인다." } },
      { name: "octaves", range: "1–5", text: { en: "Octaves of each fbm call (3 calls).", ko: "fbm 호출(3회) 각각의 옥타브." } },
      { name: "q", range: "−1…1", text: { en: "Out: the warp vector, free to reuse for color.", ko: "출력. 워프 벡터. 색에 그대로 다시 쓸 수 있다." } },
    ],
    returns: { range: "0–1", text: { en: "The warped fbm.", ko: "워프한 fbm." } },
    ops: { en: "3 fbm calls (15 value-noise calls at 5 octaves)", ko: "fbm 3회(5옥타브면 value noise 15회)" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 q;
float n = noise_warp1(coord_aspect(c.uv, c.aspect) * 2.5 + vec2(c.time * 0.05, c.seed), 1.5, 4, q);
return vec4(n, n * 0.6 + 0.2 * q.x, 0.5 + 0.3 * q.y, 1.0);`,
    },
    mistakes: [
      { en: "Nesting two `noise_warp1` calls to get more swirl: that is `noise_warp2`, and it belongs in a T2 field.", ko: "소용돌이를 늘리려고 `noise_warp1`을 두 번 겹친다. 그건 `noise_warp2`이고 T2 필드에서 쓴다." },
      { en: "Computing extra fbm for color: reuse `q` instead, it costs nothing.", ko: "색을 위해 fbm을 더 계산한다. `q`를 다시 쓰면 비용이 없다." },
    ],
    credit: "Domain warping after Inigo Quilez, \"Domain Warping\" (iquilezles.org/articles/warp), including the offset (5.2, 1.3).",
  },

  "noise.warp2": {
    summary: {
      en: "Two levels of domain warping: the deep, folded look of ink in water. 5 fbm calls, so keep it to a T2 field rendered at 0.5×.",
      ko: "2단 도메인 워프. 물속 잉크처럼 깊게 접힌 형태. fbm 5회라서 0.5배로 그리는 T2 필드에서 쓴다.",
    },
    signatures: ["float noise_warp2(vec2 p, float amount, int octaves)", "float noise_warp2(vec2 p, float amount, int octaves, out vec2 q, out vec2 r)"],
    params: [
      { name: "p", range: "any", text: { en: "Noise space.", ko: "노이즈 공간." } },
      { name: "amount", range: "0–4", text: { en: "Push distance at both levels.", ko: "두 단계 모두의 밀어내는 거리." } },
      { name: "octaves", range: "1–5", text: { en: "Octaves of each of the 5 fbm calls; 3–4 is plenty in a low-resolution field.", ko: "fbm 5회 각각의 옥타브. 저해상도 필드에서는 3–4면 충분하다." } },
      { name: "q, r", range: "−1…1", text: { en: "Out: the two warp vectors, for color.", ko: "출력. 두 워프 벡터. 색에 쓴다." } },
    ],
    returns: { range: "0–1", text: { en: "The twice-warped fbm.", ko: "두 번 워프한 fbm." } },
    ops: { en: "5 fbm calls (25 value-noise calls at 5 octaves)", ko: "fbm 5회(5옥타브면 value noise 25회)" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 q, r;
float n = noise_warp2(coord_aspect(c.uv, c.aspect) * 2.0 + vec2(c.time * 0.04, c.seed), 2.0, 4, q, r);
return vec4(n, 0.5 + 0.4 * r.x, 0.5 + 0.4 * length(q) - 0.2, 1.0);`,
    },
    mistakes: [
      { en: "Using it in a T1 effect at full resolution: on a weak integrated GPU it alone takes 5 to 9 ms of T1's 3.2. The compiler warns; declare the effect T2.", ko: "T1 효과에서 전체 해상도로 쓴다. 약한 내장 GPU에서 이것 하나만으로 5–9ms가 들어 T1 예산 3.2ms를 넘는다. 컴파일러가 경고한다. 효과를 T2로 선언한다." },
      { en: "Adding grain or fine detail inside the field: it is upscaled and blurs. Put grain in a full-resolution pointwise layer above.", ko: "필드 안에 그레인이나 잔디테일을 넣는다. 필드는 확대되어 흐려진다. 그레인은 위에 있는 전체 해상도 pointwise 레이어에 둔다." },
    ],
    tier: { en: "T2: call it in the low-resolution field of an effect declared T2. At full resolution it costs about three times as much, and the compiler warns.", ko: "T2: T2로 선언한 효과의 저해상도 필드에서 부른다. 전체 해상도에서는 비용이 세 배쯤 들고 컴파일러가 경고한다." },
    credit: "Two-level domain warping after Inigo Quilez, \"Domain Warping\" (iquilezles.org/articles/warp), including the offsets.",
  },

  "noise.voronoi": {
    summary: {
      en: "Cellular (Worley) noise over the 3×3 neighbouring cells: distance to the nearest and second-nearest point and the nearest cell's id. Cells, caustics, cracked glass.",
      ko: "주변 3×3 칸을 보는 셀룰러(Worley) 노이즈. 가장 가까운 점과 두 번째로 가까운 점까지의 거리, 가장 가까운 칸의 id를 준다. 세포, 커스틱, 깨진 유리.",
    },
    signatures: ["vec3 noise_voronoi(vec2 p, float jitter, float phase)"],
    params: [
      { name: "p", range: "any", text: { en: "Noise space; one cell per unit.", ko: "노이즈 공간. 1마다 칸 하나." } },
      { name: "jitter", range: "0–1", text: { en: "0 is a square grid, 1 fully irregular.", ko: "0은 정사각 격자, 1은 완전히 불규칙." } },
      { name: "phase", range: "any", text: { en: "Animates the points around their cells; pass time.", ko: "점이 칸 안에서 움직인다. 시간을 넘긴다." } },
    ],
    returns: {
      range: "x 0–0.9, y ≥ x, z 0–1",
      text: { en: "x: distance to the nearest point (F1); y: to the second (F2, approximate at the edges of the 3×3 window); z: a random id of the nearest cell. `y - x` draws the cell borders.", ko: "x: 가장 가까운 점까지 거리(F1). y: 두 번째 점까지(F2, 3×3 창 가장자리에서는 근사). z: 가장 가까운 칸의 난수 id. `y - x`로 칸 경계를 그린다." },
    },
    ops: { en: "9 hashes and 9 sin pairs", ko: "해시 9회, sin 9쌍" },
    example: {
      kind: "generator",
      glsl: glsl`vec3 v = noise_voronoi(coord_aspect(c.uv, c.aspect) * 6.0, 1.0, c.time * 0.5);
float edge = smoothstep(0.0, 0.08, v.y - v.x);
return vec4(vec3(v.z * edge), 1.0);`,
    },
    mistakes: [
      { en: "Treating F2 as exact: with jitter 1 the true second point can lie outside the window; fine for borders, not for measuring.", ko: "F2를 정확하다고 본다. jitter가 1이면 진짜 두 번째 점이 창 밖에 있을 수 있다. 경계선에는 충분하지만 측정에는 맞지 않는다." },
      { en: "Drawing borders with `step` on `y - x`: they alias. Use `smoothstep` with a width, or `sdf_aastep`.", ko: "`y - x`에 `step`으로 경계를 그리면 계단이 진다. 폭을 준 `smoothstep`이나 `sdf_aastep`을 쓴다." },
    ],
    credit: "Cellular noise after Steven Worley, \"A Cellular Texture Basis Function\" (SIGGRAPH 1996).",
  },

  "pattern.idwPoints": {
    summary: {
      en: "Inverse-distance-weighted color points: every pixel is a weighted average of up to 8 colors, heavier the closer their point. The core of a mesh gradient. The effect loops over its points and adds `pattern_idwPoint` for each; `pattern_idwBlend` divides the sum.",
      ko: "역거리 가중 색점. 픽셀마다 최대 8개 색의 가중 평균을 내고, 점이 가까울수록 무겁게 친다. 메시 그라디언트의 핵심. 효과가 점마다 루프를 돌며 `pattern_idwPoint`를 더하고, `pattern_idwBlend`가 그 합을 나눈다.",
    },
    signatures: ["vec4 pattern_idwPoint(vec2 p, vec2 point, vec3 value, float power)", "vec3 pattern_idwBlend(vec4 sum)"],
    params: [
      { name: "p", range: "any", text: { en: "The pixel, in the same space as the points (usually `coord_aspect`).", ko: "픽셀. 점과 같은 공간(보통 `coord_aspect`)." } },
      { name: "point", range: "any", text: { en: "One point's position; usually moved on the CPU (`cpu` step) once per frame and read from a uniform array.", ko: "점 하나의 위치. 보통 CPU(`cpu` 단계)에서 프레임마다 한 번 움직이고 uniform 배열에서 읽는다." } },
      { name: "value", range: "OKLab", text: { en: "That point's color, in OKLab so the blends stay vivid; convert the result with `color_oklabToLinear`.", ko: "그 점의 색. 섞인 색이 탁해지지 않도록 OKLab으로 넘기고, 결과를 `color_oklabToLinear`로 바꾼다." } },
      { name: "power", range: "1–6", text: { en: "Falloff; 2 is soft, 3.5 is the usual mesh look, 6 nearly hard cells.", ko: "감쇠. 2는 부드럽고, 3.5가 흔한 메시 룩, 6이면 거의 딱딱한 칸이다." } },
      { name: "sum", range: "xyz weighted values, w weights", text: { en: "The `pattern_idwPoint` results of every point, added up.", ko: "모든 점의 `pattern_idwPoint` 결과를 더한 값." } },
    ],
    returns: {
      range: "within the values",
      text: {
        en: "`pattern_idwPoint`: (weight × value, weight) for one point. `pattern_idwBlend`: the weighted average, in the space of the values.",
        ko: "`pattern_idwPoint`: 점 하나의 (가중치 × 값, 가중치). `pattern_idwBlend`: 가중 평균. 값과 같은 공간.",
      },
    },
    ops: { en: "Per point: one pow and one division. One division to blend", ko: "점마다 pow 1회, 나눗셈 1회. 섞을 때 나눗셈 1회" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
vec4 sum = vec4(0.0);
for (int i = 0; i < 6; i++) {
  float a = float(i) * 2.399 + c.time * 0.2;
  vec2 point = 0.35 * vec2(cos(a), sin(a * 1.3));
  vec3 color = vec3(0.7, 0.15 * cos(float(i) * 1.7), 0.15 * sin(float(i) * 1.7));
  sum += pattern_idwPoint(p, point, color, 3.5);
}
return vec4(color_oklabToLinear(pattern_idwBlend(sum)), 1.0);`,
    },
    mistakes: [
      { en: "Averaging sRGB or linear colors: the midpoints turn grey or muddy. Average OKLab.", ko: "sRGB나 linear 색을 평균한다. 중간색이 회색이나 탁한 색이 된다. OKLab으로 평균한다." },
      { en: "Moving the points in the shader with noise: that is per-pixel work for a per-frame value. Move them in `cpu`.", ko: "셰이더 안에서 노이즈로 점을 움직인다. 프레임마다 한 번이면 될 값을 픽셀마다 계산한다. `cpu`에서 움직인다." },
      {
        en: "Copying the points or colors into local arrays, or passing an array to a helper function: GLSL copies an array argument at every call, per pixel (measured on SwiftShader with four points: 17× the baseline instead of 9× for the same picture). Index the uniform arrays inside the loop.",
        ko: "점이나 색을 지역 배열로 옮기거나 배열을 보조 함수에 넘긴다. GLSL은 배열 인자를 호출할 때마다, 픽셀마다 복사한다(SwiftShader 실측, 점 4개: 같은 그림이 기준의 9배가 아니라 17배). 루프 안에서 uniform 배열을 바로 인덱싱한다.",
      },
    ],
  },

  "pattern.ribbon": {
    summary: {
      en: "Sine ribbons and curtains: a soft band along y = y0 + amp·sin(freq·x + phase), or a curtain that hangs from that hem and fades upward. Auroras, waves, flowing lines.",
      ko: "사인 리본과 커튼. y = y0 + amp·sin(freq·x + phase)를 따라가는 부드러운 띠, 또는 그 선을 밑단으로 위로 사라지는 커튼. 오로라, 물결, 흐르는 선.",
    },
    signatures: [
      "float pattern_ribbon(vec2 p, float y0, float amp, float freq, float phase, float width)",
      "float pattern_curtain(vec2 p, float y0, float amp, float freq, float phase, float height)",
    ],
    params: [
      { name: "p", range: "any", text: { en: "The point; warp `p.x` with noise first for an irregular hem.", ko: "점. 밑단을 불규칙하게 하려면 먼저 `p.x`를 노이즈로 흔든다." } },
      { name: "y0, amp", range: "units of p", text: { en: "Center line and wave height.", ko: "중심선과 물결 높이." } },
      { name: "freq, phase", range: "radians per unit, radians", text: { en: "Wave frequency and offset; animate `phase`.", ko: "물결 주파수와 위상. `phase`로 움직인다." } },
      { name: "width", range: "> 0", text: { en: "Half-width of the ribbon's falloff.", ko: "리본이 사라지는 반폭." } },
      { name: "height", range: "> 0", text: { en: "How far the curtain reaches above its hem.", ko: "커튼이 밑단 위로 뻗는 높이." } },
    ],
    returns: { range: "0–1", text: { en: "Coverage; brightest on the line (ribbon) or just above the hem (curtain).", ko: "덮임 정도. 리본은 선 위에서, 커튼은 밑단 바로 위에서 가장 밝다." } },
    ops: { en: "One sin, one cos, one inversesqrt", ko: "sin 1회, cos 1회, inversesqrt 1회" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
float wobble = 0.15 * noise_simplex2(vec2(p.x * 1.5, c.time * 0.2));
float body = pattern_curtain(vec2(p.x + wobble, p.y), -0.15, 0.08, 4.0, c.time, 0.5);
float line = pattern_ribbon(p, 0.2, 0.05, 6.0, -c.time * 1.3, 0.03);
return vec4(vec3(0.1, 0.8, 0.5) * body + vec3(0.6, 0.4, 1.0) * line, 1.0);`,
    },
    mistakes: [
      { en: "Measuring the vertical distance only: the ribbon gets thin on steep slopes. This chunk divides by the slope already; do not undo it.", ko: "세로 거리만 재면 기울기가 큰 곳에서 리본이 가늘어진다. 이 조각은 이미 기울기로 나눈다. 되돌리지 않는다." },
      { en: "Stacking more than 4 ribbons per layer: each is a sin and a cos per pixel; use a loop bounded at 8 and keep the count low.", ko: "레이어 하나에 리본을 4개보다 많이 쌓는다. 하나마다 픽셀당 sin과 cos가 든다. 상한 8인 루프에 넣고 개수를 적게 둔다." },
    ],
  },

  "pattern.metaball": {
    summary: {
      en: "Metaball kernels (1 − d²/r²)³: sum them and threshold the sum, and nearby blobs melt into each other.",
      ko: "메타볼 커널 (1 − d²/r²)³. 합한 뒤 임곗값을 걸면 가까운 덩어리끼리 녹아 붙는다.",
    },
    signatures: ["float pattern_metaball(vec2 p, vec2 center, float radius)", "float pattern_metaballs(vec2 p, vec3 balls[8], int count)"],
    params: [
      { name: "center, radius", range: "units of p; radius > 0", text: { en: "One ball; the kernel is 0 beyond the radius.", ko: "공 하나. 반지름 밖에서는 커널이 0이다." } },
      { name: "balls", range: "xy center, z radius", text: { en: "Up to 8 balls, usually moved in `cpu`.", ko: "최대 8개의 공. 보통 `cpu`에서 움직인다." } },
      { name: "count", range: "1–8", text: { en: "Balls in use.", ko: "쓰는 공의 수." } },
    ],
    returns: { range: "≥ 0", text: { en: "The field; one ball alone is 1 at its center. Threshold around 0.3–0.5.", ko: "필드 값. 공 하나만 있으면 중심에서 1이다. 0.3–0.5 근처에서 임곗값을 건다." } },
    ops: { en: "A dot and a cube per ball", ko: "공마다 dot 1회와 세제곱" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
vec3 balls[8];
for (int i = 0; i < 8; i++) {
  float a = float(i) * 1.7 + c.time * (0.3 + 0.05 * float(i));
  balls[i] = vec3(0.3 * cos(a), 0.25 * sin(a * 1.4), 0.18);
}
float f = pattern_metaballs(p, balls, 6);
float inside = sdf_aastep(0.4, f);
return vec4(vec3(inside), 1.0);`,
    },
    mistakes: [
      { en: "Thresholding with `step`: the outline aliases. Use `sdf_aastep(threshold, field)`.", ko: "`step`으로 임곗값을 걸면 윤곽이 계단진다. `sdf_aastep(threshold, field)`를 쓴다." },
      { en: "Treating the field as a distance: it is not one; strokes of constant width need a real SDF and `sdf_smin`.", ko: "필드를 거리로 다룬다. 거리가 아니다. 두께가 일정한 외곽선이 필요하면 진짜 SDF와 `sdf_smin`을 쓴다." },
    ],
  },

  "pattern.triWarp": {
    summary: {
      en: "Repeated trigonometric warp: each step bends x by a sine of y and y by a cosine of x, at rising frequency. Silk, liquid chrome, folded fabric.",
      ko: "반복 삼각함수 워프. 단계마다 x를 y의 사인만큼, y를 x의 코사인만큼 휘고 주파수를 높인다. 실크, 리퀴드 크롬, 접힌 천.",
    },
    signatures: ["vec2 pattern_triWarp(vec2 p, int detail, float t)"],
    params: [
      { name: "p", range: "about −3…3", text: { en: "The point; scale sets the fold size.", ko: "점. 배율이 주름 크기를 정한다." } },
      { name: "detail", range: "1–8", text: { en: "Warp steps; 4–6 is silk. The loop is bounded at 8.", ko: "워프 단계 수. 4–6이면 실크. 루프 상한은 8." } },
      { name: "t", range: "any", text: { en: "Time.", ko: "시간." } },
    ],
    returns: { range: "near p", text: { en: "The warped point; feed it to a sine, a ramp or a palette.", ko: "휜 점. 사인, 램프, 팔레트에 넣는다." } },
    ops: { en: "`detail` × (one sin, one cos)", ko: "`detail` × (sin 1회, cos 1회)" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 q = pattern_triWarp(coord_aspect(c.uv, c.aspect) * 3.0, 6, c.time * 0.4);
float v = 0.5 + 0.5 * sin(q.x + q.y);
return vec4(color_cosinePalette(v, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.1, 0.2)), 1.0);`,
    },
    mistakes: [
      { en: "Using it at a large scale (p beyond ±10): the high steps alias into noise. Lower `detail` instead.", ko: "큰 배율(p가 ±10 밖)로 쓰면 높은 단계가 노이즈처럼 앨리어싱된다. 대신 `detail`을 낮춘다." },
      { en: "Expecting the same look at another `detail`: each step changes the shape, not only the fineness.", ko: "`detail`을 바꿔도 같은 모양일 거라 생각한다. 단계마다 모양 자체가 바뀐다." },
    ],
  },

  "pattern.hashCells": {
    summary: {
      en: "Hashed cells over a 3×3 neighbourhood: a random point in some cells, each with its own size and twinkle. Star fields, sparkles, dust; layer two scales for parallax.",
      ko: "3×3 이웃을 보는 해시 칸. 일부 칸에 무작위 점이 하나씩 있고, 점마다 크기와 반짝임이 다르다. 별밭, 반짝이, 먼지. 배율 두 개를 겹치면 시차가 생긴다.",
    },
    signatures: ["vec2 pattern_hashCells(vec2 p, float density, float size, float phase)"],
    params: [
      { name: "p", range: "any", text: { en: "Cell space; one unit per cell.", ko: "칸 공간. 1이 한 칸." } },
      { name: "density", range: "0–1", text: { en: "Share of cells that hold a point.", ko: "점이 있는 칸의 비율." } },
      { name: "size", range: "0.02–0.4", text: { en: "Point radius in cells; points never get smaller than a pixel.", ko: "칸 단위 점 반지름. 점은 픽셀보다 작아지지 않는다." } },
      { name: "phase", range: "any", text: { en: "Twinkle; pass time.", ko: "반짝임. 시간을 넘긴다." } },
    ],
    returns: { range: "x 0–1, y 0–1", text: { en: "x: brightness of the brightest point here; y: its random id, for tinting.", ko: "x: 이 픽셀에서 가장 밝은 점의 밝기. y: 그 점의 난수 id(색을 입힐 때)." } },
    ops: { en: "9 hashes, 9 lengths, 9 sin", ko: "해시 9회, length 9회, sin 9회" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
vec2 far = pattern_hashCells(p * 40.0 + vec2(c.time * 0.5, 0.0), 0.35, 0.12, c.time * 2.0);
vec2 near = pattern_hashCells(p * 14.0 + vec2(c.time * 1.5, 0.0), 0.2, 0.08, c.time * 3.0);
float light = far.x * 0.6 + near.x;
return vec4(vec3(light) * mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.9, 0.8), near.y), 1.0);`,
    },
    mistakes: [
      { en: "Calling it inside a non-uniform branch: it uses `fwidth`, which is undefined there. Call it unconditionally and use the result in the branch.", ko: "균일하지 않은 분기 안에서 부른다. 안에서 `fwidth`를 쓰므로 결과가 정의되지 않는다. 분기 밖에서 부르고 결과만 분기에서 쓴다." },
      { en: "Using a size above 0.5: points are cut by the 3×3 window and show square edges.", ko: "크기를 0.5보다 크게 준다. 점이 3×3 창에 잘려 네모난 가장자리가 보인다." },
    ],
  },

  "pattern.curveGlow": {
    summary: {
      en: "Glowing lines from a distance: an antialiased core of `width` plus a 1/d halo. `pattern_sineDist` gives the distance to a sine curve; any SDF works too. Neon lines, threads.",
      ko: "거리로 그리는 빛나는 선. 폭 `width`의 안티에일리어싱된 심과 1/d 헤일로. `pattern_sineDist`가 사인 곡선까지의 거리를 주고, 다른 SDF도 쓸 수 있다. 네온 선, 실.",
    },
    signatures: ["float pattern_sineDist(vec2 p, float amp, float freq, float phase)", "float pattern_curveGlow(float d, float width, float glow)"],
    params: [
      { name: "d", range: "signed distance", text: { en: "Distance to the curve, in any units.", ko: "곡선까지의 거리. 단위는 자유." } },
      { name: "width", range: "> 0, units of d", text: { en: "Core thickness.", ko: "심의 두께." } },
      { name: "glow", range: "0–2", text: { en: "Halo strength; 0 is a plain line.", ko: "헤일로 세기. 0이면 그냥 선." } },
    ],
    returns: { range: "0 … 1 + glow", text: { en: "Light, above 1 near the core: add it in linear and tonemap.", ko: "빛의 양. 심 근처에서 1을 넘는다. linear에서 더하고 톤맵한다." } },
    ops: { en: "One fwidth, one smoothstep, one division", ko: "fwidth 1회, smoothstep 1회, 나눗셈 1회" },
    example: {
      kind: "generator",
      glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
vec3 light = vec3(0.0);
for (int i = 0; i < 4; i++) {
  float k = float(i);
  float d = pattern_sineDist(p - vec2(0.0, 0.08 * k - 0.12), 0.1, 5.0 + k, c.time + k);
  light += pattern_curveGlow(d, 0.006, 0.3) * vec3(0.3 + 0.2 * k, 0.5, 1.0 - 0.2 * k);
}
return vec4(finish_reinhard(light), 1.0);`,
    },
    mistakes: [
      { en: "Drawing dozens of curves per pixel: the cost is curves × pixels. Keep it to 8 or fewer, or render them in a T2 field.", ko: "픽셀마다 곡선 수십 개를 그린다. 비용은 곡선 수 × 픽셀 수다. 8개 이하로 두거나 T2 필드에서 그린다." },
      { en: "Clamping the result to 1 before adding: the halo then cannot build up where lines cross.", ko: "더하기 전에 1로 자른다. 선이 겹치는 곳에서 헤일로가 쌓이지 못한다." },
    ],
  },

  "sdf.circle": {
    summary: { en: "Signed distance to a circle centered at the origin.", ko: "원점이 중심인 원까지의 부호 거리." },
    signatures: ["float sdf_circle(vec2 p, float r)"],
    params: [
      { name: "p", range: "any", text: { en: "The point relative to the center (`p - center`).", ko: "중심 기준의 점(`p - center`)." } },
      { name: "r", range: "≥ 0", text: { en: "Radius, in the units of p.", ko: "반지름. p와 같은 단위." } },
    ],
    returns: { range: "≥ −r", text: { en: "Negative inside, 0 on the edge.", ko: "안쪽은 음수, 경계에서 0." } },
    ops: { en: "One length", ko: "length 1회" },
    example: {
      kind: "shape",
      glsl: glsl`return sdf_circle(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y));`,
    },
    mistakes: [
      { en: "Using uv for a shape layer: shape layers return distance in CSS px, so build `p` from `c.px` and `c.res`.", ko: "shape 레이어에 uv를 쓴다. shape 레이어는 CSS px 단위 거리를 돌려주므로 `c.px`와 `c.res`로 `p`를 만든다." },
      { en: "Scaling p to stretch the circle: the result is no longer a distance; edges blur unevenly.", ko: "원을 늘이려고 p에 배율을 곱한다. 결과가 더는 거리가 아니어서 가장자리가 고르지 않게 흐려진다." },
    ],
  },

  "sdf.ring": {
    summary: { en: "Signed distance to a ring (an annulus) of radius r and thickness width.", ko: "반지름 r, 두께 width인 고리까지의 부호 거리." },
    signatures: ["float sdf_ring(vec2 p, float r, float width)"],
    params: [
      { name: "p", range: "any", text: { en: "The point relative to the center.", ko: "중심 기준의 점." } },
      { name: "r", range: "≥ 0", text: { en: "Radius of the ring's middle line.", ko: "고리 가운데 선의 반지름." } },
      { name: "width", range: "≥ 0", text: { en: "Thickness.", ko: "두께." } },
    ],
    returns: { range: "≥ −width/2", text: { en: "Negative inside the band.", ko: "띠 안쪽은 음수." } },
    ops: { en: "One length, one abs", ko: "length 1회, abs 1회" },
    example: {
      kind: "shape",
      glsl: glsl`return sdf_ring(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y), 12.0);`,
    },
    mistakes: [
      { en: "Building a ring as `max(circle(r1), -circle(r0))`: that is not an exact distance outside; use this.", ko: "`max(circle(r1), -circle(r0))`로 고리를 만든다. 바깥에서 정확한 거리가 아니다. 이 조각을 쓴다." },
      { en: "Expecting `width` to be the half-width: it is the full thickness.", ko: "`width`를 반폭으로 생각한다. 전체 두께다." },
    ],
  },

  "sdf.arc": {
    summary: { en: "Signed distance to an arc with round caps: progress rings, gauges, partial outlines.", ko: "끝이 둥근 호까지의 부호 거리. 진행 고리, 게이지, 일부만 그린 외곽선." },
    signatures: ["float sdf_arc(vec2 p, float r, float width, float dir, float aperture)"],
    params: [
      { name: "p", range: "any", text: { en: "The point relative to the center.", ko: "중심 기준의 점." } },
      { name: "r, width", range: "≥ 0", text: { en: "Radius of the middle line and thickness.", ko: "가운데 선의 반지름과 두께." } },
      { name: "dir", range: "radians", text: { en: "Direction of the arc's middle, counter-clockwise from +x.", ko: "호 가운데의 방향. +x에서 반시계 방향." } },
      { name: "aperture", range: "0–π", text: { en: "Half the arc's angle: π is a full ring.", ko: "호 각도의 절반. π면 온전한 고리다." } },
    ],
    returns: { range: "≥ −width/2", text: { en: "Negative inside the stroke.", ko: "선 안쪽은 음수." } },
    ops: { en: "One rotation, one sin/cos pair, one length", ko: "회전 1회, sin/cos 1쌍, length 1회" },
    example: {
      kind: "shape",
      glsl: glsl`float t = fract(c.time * 0.2);
return sdf_arc(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y), 10.0, 1.5708 - 3.14159 * t, 3.14159 * t);`,
    },
    mistakes: [
      { en: "Passing the full angle as `aperture`: the arc comes out twice as long.", ko: "전체 각도를 `aperture`로 넘긴다. 호가 두 배로 길어진다." },
      { en: "Drawing a progress ring that starts at 12 o'clock with `dir = π/2`: the middle sits there, so it grows both ways. Set `dir = π/2 − aperture`.", ko: "12시에서 시작하는 진행 고리를 `dir = π/2`로 그린다. 가운데가 12시에 있어 양쪽으로 자란다. `dir = π/2 − aperture`로 둔다." },
    ],
  },

  "sdf.box": {
    summary: { en: "Exact signed distance to an axis-aligned rectangle.", ko: "축에 맞춘 직사각형까지의 정확한 부호 거리." },
    signatures: ["float sdf_box(vec2 p, vec2 halfSize)"],
    params: [
      { name: "p", range: "any", text: { en: "The point relative to the center.", ko: "중심 기준의 점." } },
      { name: "halfSize", range: "≥ 0", text: { en: "Half the width and height.", ko: "너비와 높이의 절반." } },
    ],
    returns: { range: "≥ −min(halfSize)", text: { en: "Negative inside; exact outside, including near corners.", ko: "안쪽은 음수. 모서리 근처를 포함해 바깥에서 정확하다." } },
    ops: { en: "One length, a few max/min", ko: "length 1회, max/min 몇 회" },
    example: {
      kind: "shape",
      glsl: glsl`return sdf_box(c.px - 0.5 * c.res, vec2(0.3, 0.2) * c.res);`,
    },
    mistakes: [
      { en: "Passing the full size: the box comes out twice as big.", ko: "전체 크기를 넘기면 상자가 두 배가 된다." },
      { en: "Rotating the box by rotating `halfSize`: rotate `p` instead (`coord_rotate2(p, -angle)`).", ko: "`halfSize`를 돌려서 상자를 돌린다. 대신 `p`를 돌린다(`coord_rotate2(p, -angle)`)." },
    ],
  },

  "sdf.roundedBox": {
    summary: {
      en: "Signed distance to a rectangle with rounded corners, one radius per corner in CSS order. Matches an element's `border-radius` when built from `c.px`.",
      ko: "모서리가 둥근 직사각형까지의 부호 거리. 모서리마다 반지름을 CSS 순서로 받는다. `c.px`로 만들면 요소의 `border-radius`와 맞는다.",
    },
    signatures: ["float sdf_roundedBox(vec2 p, vec2 halfSize, vec4 radii)", "float sdf_roundedBox(vec2 p, vec2 halfSize, float radius)"],
    params: [
      { name: "p", range: "any", text: { en: "The point relative to the center, y up.", ko: "중심 기준의 점. y는 위쪽." } },
      { name: "halfSize", range: "≥ 0", text: { en: "Half the width and height.", ko: "너비와 높이의 절반." } },
      { name: "radii", range: "0 … min(halfSize)", text: { en: "Top-left, top-right, bottom-right, bottom-left, like CSS; clamped to the box.", ko: "CSS처럼 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래. 상자 크기로 잘린다." } },
    ],
    returns: { range: "≥ −min(halfSize)", text: { en: "Negative inside.", ko: "안쪽은 음수." } },
    ops: { en: "Two selects, one length", ko: "선택 2회, length 1회" },
    example: {
      kind: "shape",
      glsl: glsl`return sdf_roundedBox(c.px - 0.5 * c.res, 0.5 * c.res - 24.0, vec4(32.0, 32.0, 8.0, 8.0));`,
    },
    mistakes: [
      { en: "Using IQ's corner order: his radii go x = top-right, y = bottom-right, z = top-left, w = bottom-left. Pottery uses CSS order.", ko: "IQ의 모서리 순서(x 오른쪽 위, y 오른쪽 아래, z 왼쪽 위, w 왼쪽 아래)를 쓴다. Pottery는 CSS 순서다." },
      { en: "Forgetting that `c.px` has y up: top and bottom radii swap if you flip y yourself.", ko: "`c.px`의 y가 위쪽인 것을 잊는다. y를 직접 뒤집으면 위아래 반지름이 바뀐다." },
    ],
  },

  "sdf.capsule": {
    summary: {
      en: "Signed distance to a capsule (a thick segment with round ends); `sdf_segment` also returns where along the segment the closest point is.",
      ko: "캡슐(끝이 둥근 두꺼운 선분)까지의 부호 거리. `sdf_segment`는 가장 가까운 점이 선분의 어디에 있는지도 돌려준다.",
    },
    signatures: ["float sdf_capsule(vec2 p, vec2 a, vec2 b, float r)", "vec2 sdf_segment(vec2 p, vec2 a, vec2 b)"],
    params: [
      { name: "a, b", range: "any", text: { en: "End points; equal points make a circle.", ko: "양 끝점. 두 점이 같으면 원이 된다." } },
      { name: "r", range: "≥ 0", text: { en: "Radius (half the thickness).", ko: "반지름(두께의 절반)." } },
    ],
    returns: { range: "capsule ≥ −r; segment: x ≥ 0, y 0–1", text: { en: "Capsule: negative inside. Segment: (distance, position from a = 0 to b = 1).", ko: "캡슐: 안쪽은 음수. 선분: (거리, a = 0에서 b = 1까지의 위치)." } },
    ops: { en: "Two dots, one length", ko: "dot 2회, length 1회" },
    example: {
      kind: "shape",
      glsl: glsl`vec2 a = c.res * vec2(0.25, 0.4);
vec2 b = c.res * vec2(0.75, 0.6);
return sdf_capsule(c.px, a, b, 18.0);`,
    },
    mistakes: [
      { en: "Drawing a polyline as many capsules with `+`: union is `min`, not a sum.", ko: "꺾은선을 캡슐 여러 개의 `+`로 그린다. 합집합은 합이 아니라 `min`이다." },
      { en: "Tapering by lerping `r` outside: use `sdf_segment(...).y` to pick the radius along the segment.", ko: "선분 밖에서 `r`을 보간해 두께를 줄인다. `sdf_segment(...).y`로 선분 위치에 맞는 반지름을 고른다." },
    ],
  },

  "sdf.smin": {
    summary: {
      en: "Smooth minimum: a union of two distances that melts them together over a blend width k. `sdf_smin2` also returns how much of b to mix into a's color.",
      ko: "부드러운 최솟값. 두 거리의 합집합을 폭 k에 걸쳐 녹여 붙인다. `sdf_smin2`는 a의 색에 b의 색을 얼마나 섞을지도 돌려준다.",
    },
    signatures: ["float sdf_smin(float a, float b, float k)", "vec2 sdf_smin2(float a, float b, float k)"],
    params: [
      { name: "a, b", range: "distances", text: { en: "Two signed distances in the same units.", ko: "같은 단위의 두 부호 거리." } },
      { name: "k", range: "≥ 0, units of a and b", text: { en: "How far the join is rounded: the union grows by k where the two distances are equal, and they blend wherever they differ by less than 4k. 0 is a plain `min`.", ko: "이음매를 둥글리는 정도. 두 거리가 같은 곳에서 합집합이 k만큼 자라고, 두 거리의 차가 4k보다 작은 곳에서 섞인다. 0이면 그냥 `min`." } },
    ],
    returns: { range: "≤ min(a, b)", text: { en: "smin: the blended distance. smin2.y: 0 = a's color, 1 = b's.", ko: "smin: 섞인 거리. smin2.y: 0이면 a의 색, 1이면 b의 색." } },
    ops: { en: "A few multiply-adds", ko: "곱셈·덧셈 몇 회" },
    example: {
      kind: "shape",
      glsl: glsl`vec2 p = c.px - 0.5 * c.res;
float r = 0.15 * min(c.res.x, c.res.y);
float a = sdf_circle(p - vec2(-0.6 * r + 0.5 * r * sin(c.time), 0.0), r);
float b = sdf_circle(p - vec2(0.6 * r, 0.0), r);
return sdf_smin(a, b, 0.4 * r);`,
    },
    mistakes: [
      { en: "Expecting order not to matter with three or more shapes: quadratic smin is not associative; blend in a fixed order.", ko: "도형이 셋 이상이어도 순서가 상관없다고 생각한다. 2차 smin은 결합 법칙이 성립하지 않는다. 정해진 순서로 섞는다." },
      { en: "Giving k in a different unit from the distances (uv vs px): the blend disappears or swallows everything.", ko: "k를 거리와 다른 단위(uv와 px)로 준다. 섞임이 사라지거나 전부를 삼킨다." },
    ],
    credit: "Quadratic smooth minimum with k normalized to the blend width, after Inigo Quilez, \"smooth minimum\" (iquilezles.org/articles/smin).",
  },

  "sdf.aastep": {
    summary: {
      en: "Antialiased step: a one-pixel smooth edge at any scale, measured with `fwidth`. `sdf_fill`/`sdf_stroke` turn a distance into coverage; `sdf_fillPx` does it without derivatives when the distance is already in pixels.",
      ko: "안티에일리어싱 계단. `fwidth`로 재서 어느 배율에서든 1픽셀 폭의 부드러운 경계를 만든다. `sdf_fill`/`sdf_stroke`는 거리를 덮임 정도로 바꾸고, 거리가 이미 픽셀 단위면 `sdf_fillPx`가 미분 없이 한다.",
    },
    signatures: ["float sdf_aastep(float edge, float x)", "float sdf_fill(float d)", "float sdf_stroke(float d, float width)", "float sdf_fillPx(float dpx)"],
    params: [
      { name: "edge, x", range: "any", text: { en: "Threshold and value: any smooth field (a distance, a noise, a metaball sum).", ko: "임곗값과 값. 거리, 노이즈, 메타볼 합 등 매끄러운 필드면 된다." } },
      { name: "d", range: "signed distance", text: { en: "Negative inside.", ko: "안쪽이 음수." } },
      { name: "dpx", range: "device px", text: { en: "A distance already in device pixels.", ko: "이미 장치 픽셀 단위인 거리." } },
    ],
    returns: { range: "0–1", text: { en: "Coverage: 0 below the edge, 1 above (fill: 1 inside).", ko: "덮임 정도. 경계 아래는 0, 위는 1(fill은 안쪽이 1)." } },
    ops: { en: "One fwidth, one smoothstep", ko: "fwidth 1회, smoothstep 1회" },
    example: {
      kind: "generator",
      glsl: glsl`float d = sdf_circle(coord_aspect(c.uv, c.aspect), 0.35);
float ring = sdf_stroke(d, 0.02);
return vec4(vec3(0.15) + vec3(0.6, 0.7, 1.0) * sdf_fill(d) * 0.4 + vec3(ring), 1.0);`,
    },
    mistakes: [
      { en: "Calling it inside an `if` that differs between neighbouring pixels: `fwidth` is undefined there and the edge breaks into blocks. Compute it first, branch after.", ko: "이웃 픽셀끼리 결과가 다른 `if` 안에서 부른다. 거기서는 `fwidth`가 정의되지 않아 경계가 블록으로 깨진다. 먼저 계산하고 나중에 분기한다." },
      { en: "Using `step`: hard edges alias, and MSAA is off on effect canvases.", ko: "`step`을 쓴다. 딱딱한 경계는 계단이 지고, 효과 캔버스는 MSAA가 꺼져 있다." },
      { en: "Writing `smoothstep(b, a, x)` with b > a to invert: GLSL leaves that undefined. Use `1.0 - smoothstep(a, b, x)`.", ko: "뒤집으려고 b > a인 `smoothstep(b, a, x)`를 쓴다. GLSL에서는 정의되지 않는다. `1.0 - smoothstep(a, b, x)`를 쓴다." },
    ],
  },

  "sdf.capsuleTrail": {
    summary: {
      en: "Distance to a trail through up to 16 points (a pointer's ring buffer, newest first), tapering from the head radius to the tail radius.",
      ko: "최대 16개 점(포인터 링버퍼, 최신이 먼저)을 잇는 꼬리까지의 거리. 머리 반지름에서 꼬리 반지름으로 가늘어진다.",
    },
    signatures: ["float sdf_capsuleTrail(vec2 p, vec2 points[16], int count, float headRadius, float tailRadius)"],
    params: [
      { name: "points", range: "any", text: { en: "Newest first. The runtime's pointer trail fills them.", ko: "최신 점이 먼저. 런타임의 포인터 트레일이 채운다." } },
      { name: "count", range: "1–16", text: { en: "Points in use; 1 draws a circle.", ko: "쓰는 점의 수. 1이면 원을 그린다." } },
      { name: "headRadius, tailRadius", range: "≥ 0", text: { en: "Radius at the newest and the oldest point.", ko: "가장 새 점과 가장 오래된 점의 반지름." } },
    ],
    returns: { range: "signed distance", text: { en: "Negative inside the trail; 1e9 when count is 0.", ko: "꼬리 안쪽은 음수. count가 0이면 1e9." } },
    ops: { en: "`count − 1` segment distances (up to 15)", ko: "선분 거리 `count − 1`회(최대 15)" },
    example: {
      kind: "shape",
      glsl: glsl`vec2 pts[16];
for (int i = 0; i < 16; i++) {
  float t = c.time - float(i) * 0.05;
  pts[i] = 0.5 * c.res + 0.3 * c.res * vec2(cos(t * 1.3), sin(t * 2.1));
}
return sdf_capsuleTrail(c.px, pts, 16, 24.0, 2.0);`,
    },
    mistakes: [
      { en: "Storing the oldest point first: the trail then tapers the wrong way.", ko: "가장 오래된 점을 먼저 넣는다. 꼬리가 반대로 가늘어진다." },
      { en: "Recording a point every frame: at 60 fps 16 points cover a quarter second. Record by distance moved.", ko: "프레임마다 점을 기록한다. 60fps에서 16개는 0.25초 분량이다. 움직인 거리 기준으로 기록한다." },
    ],
  },

  "color.oklab": {
    summary: {
      en: "OKLab ↔ linear RGB ↔ sRGB with the exact sRGB transfer curves (not pow 2.2), plus OKLCh. Mix gradients in OKLab, add light in linear, encode sRGB last.",
      ko: "정확한 sRGB 전달 곡선(pow 2.2 근사가 아님)으로 OKLab ↔ linear RGB ↔ sRGB를 오가고, OKLCh도 다룬다. 그라디언트는 OKLab에서 섞고, 빛은 linear에서 더하고, sRGB 인코딩은 마지막에 한다.",
    },
    signatures: [
      "float|vec3 color_srgbToLinear(c); float|vec3 color_linearToSrgb(c)",
      "vec3 color_linearToOklab(vec3 rgb); vec3 color_oklabToLinear(vec3 lab)",
      "vec3 color_srgbToOklab(vec3 srgb); vec3 color_oklabToSrgb(vec3 lab)",
      "vec3 color_oklabToOklch(vec3 lab); vec3 color_oklchToOklab(vec3 lch)",
    ],
    params: [
      { name: "rgb / srgb", range: "0–1 (linear may exceed 1)", text: { en: "Linear values may be HDR; `color_linearToSrgb` clamps negatives to 0.", ko: "linear 값은 1을 넘을 수 있다. `color_linearToSrgb`는 음수를 0으로 자른다." } },
      { name: "lab", range: "L 0–1, a/b about −0.4…0.4", text: { en: "OKLab: lightness and two opponent axes.", ko: "OKLab: 밝기와 두 대립 축." } },
      { name: "lch", range: "L 0–1, C 0–0.4, h radians", text: { en: "OKLCh: lightness, chroma, hue angle.", ko: "OKLCh: 밝기, 채도, 색상각." } },
    ],
    returns: { range: "see params", text: { en: "Round trips agree within 1/255 in 8-bit sRGB.", ko: "왕복 변환은 8비트 sRGB에서 1/255 안에서 일치한다." } },
    ops: { en: "Two 3×3 matrices and three cube roots (or cubes)", ko: "3×3 행렬 2회와 세제곱근(또는 세제곱) 3회" },
    example: {
      kind: "generator",
      glsl: glsl`vec3 a = color_srgbToOklab(vec3(1.0, 0.35, 0.2));
vec3 b = color_srgbToOklab(vec3(0.2, 0.4, 1.0));
vec3 lab = mix(a, b, c.uv.x);
return vec4(color_oklabToLinear(lab), 1.0);`,
    },
    mistakes: [
      { en: "Returning sRGB from `effect`: layers pass linear RGB; the output stage encodes sRGB once. Encoding twice washes colors out.", ko: "`effect`에서 sRGB를 돌려준다. 레이어 사이에서는 linear RGB가 흐르고, sRGB 인코딩은 출력 단계에서 한 번만 한다. 두 번 하면 색이 바랜다." },
      { en: "Mixing hues in OKLCh without unwrapping them on the CPU: the gradient takes the long way round the color wheel.", ko: "CPU에서 색상각을 펴지 않고 OKLCh에서 섞는다. 그라디언트가 색상환을 먼 쪽으로 돈다." },
      { en: "Using `pow(c, 2.2)`: dark tones come out too dark compared with CSS.", ko: "`pow(c, 2.2)`를 쓴다. 어두운 톤이 CSS보다 더 어둡게 나온다." },
    ],
    credit: "OKLab by Björn Ottosson, \"A perceptual color space for image processing\" (2020; the matrices are the published definition, code offered as public domain/MIT). sRGB curves from IEC 61966-2-1.",
  },

  "color.ramp": {
    summary: {
      en: "A color ramp of up to 8 stops in OKLab, smooth or stepped. `color_rampLch` interpolates OKLCh stops whose hues the CPU unwrapped, so a rainbow keeps its chroma.",
      ko: "OKLab에서 최대 8개 정지점을 잇는 색 램프. 부드럽게 또는 계단으로. `color_rampLch`는 CPU에서 색상각을 편 OKLCh 정지점을 보간해, 무지개가 채도를 잃지 않는다.",
    },
    signatures: ["vec3 color_ramp(float t, vec4 stops[8], int count, bool stepped)", "vec3 color_rampLch(float t, vec4 stops[8], int count)"],
    params: [
      { name: "t", range: "0–1", text: { en: "Position along the ramp; below the first stop gives the first color.", ko: "램프 위의 위치. 첫 정지점보다 작으면 첫 색이다." } },
      { name: "stops", range: "xyz color, w position", text: { en: "OKLab (or OKLCh with unwrapped hue in radians for `color_rampLch`), positions ascending.", ko: "OKLab(`color_rampLch`는 편 색상각을 라디안으로 담은 OKLCh). 위치는 오름차순." } },
      { name: "count", range: "1–8", text: { en: "Stops in use.", ko: "쓰는 정지점 수." } },
      { name: "stepped", range: "bool", text: { en: "Hold each stop's color until the next stop: posterized bands.", ko: "다음 정지점까지 같은 색을 유지한다. 포스터화한 띠." } },
    ],
    returns: { range: "OKLab", text: { en: "Convert with `color_oklabToLinear`.", ko: "`color_oklabToLinear`로 바꾼다." } },
    ops: { en: "Up to 7 segment tests and one mix", ko: "구간 비교 최대 7회와 mix 1회" },
    example: {
      kind: "generator",
      glsl: glsl`vec4 stops[8];
stops[0] = vec4(color_srgbToOklab(vec3(0.05, 0.02, 0.2)), 0.0);
stops[1] = vec4(color_srgbToOklab(vec3(0.9, 0.2, 0.4)), 0.5);
stops[2] = vec4(color_srgbToOklab(vec3(1.0, 0.85, 0.4)), 1.0);
float t = noise_fbm(coord_aspect(c.uv, c.aspect) * 3.0 + c.time * 0.05, 4);
vec3 lab = color_ramp(smoothstep(0.25, 0.75, t), stops, 3, c.uv.x > 0.5);
return vec4(color_oklabToLinear(lab), 1.0);`,
    },
    mistakes: [
      { en: "Passing positions out of order: later segments are skipped and colors jump.", ko: "위치를 순서 없이 넘긴다. 뒤쪽 구간이 건너뛰어지고 색이 튄다." },
      { en: "Expecting a stepped ramp to be antialiased: its band edges alias. Blur the input or soften with `sdf_aastep` between two lookups.", ko: "계단 램프가 안티에일리어싱될 거라 생각한다. 띠 경계가 계단진다. 입력을 흐리거나 두 번 조회한 뒤 `sdf_aastep`으로 부드럽게 한다." },
    ],
  },

  "color.cosinePalette": {
    summary: {
      en: "A palette from four vec3: a + b·cos(2π(c·t + d)). Twelve numbers give a whole smooth palette; good for iridescence and generated looks.",
      ko: "vec3 네 개로 만드는 팔레트 a + b·cos(2π(c·t + d)). 숫자 12개로 매끄러운 팔레트 하나가 나온다. 무지갯빛과 생성형 룩에 좋다.",
    },
    signatures: ["vec3 color_cosinePalette(float t, vec3 a, vec3 b, vec3 c, vec3 d)"],
    params: [
      { name: "t", range: "any", text: { en: "Position; the palette repeats every 1/c.", ko: "위치. 팔레트는 1/c마다 반복된다." } },
      { name: "a, b", range: "0–1", text: { en: "Brightness (offset) and contrast (amplitude).", ko: "밝기(오프셋)와 대비(진폭)." } },
      { name: "c, d", range: "0–2, 0–1", text: { en: "Frequency and phase per channel.", ko: "채널별 주파수와 위상." } },
    ],
    returns: { range: "a ± b", text: { en: "Display (sRGB-encoded) values, as in the published palettes: decode with `color_srgbToLinear` before blending. Values outside 0–1 are possible.", ko: "공개된 팔레트처럼 화면(sRGB 인코딩) 값이다. 섞기 전에 `color_srgbToLinear`로 디코딩한다. 0–1 밖의 값도 나올 수 있다." } },
    ops: { en: "Three cos", ko: "cos 3회" },
    example: {
      kind: "generator",
      glsl: glsl`vec3 srgb = color_cosinePalette(c.uv.x + c.time * 0.1, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.33, 0.67));
return vec4(color_srgbToLinear(clamp(srgb, 0.0, 1.0)), 1.0);`,
    },
    mistakes: [
      { en: "Ignoring the design tokens: a cosine palette has no token colors. Use it for accents, or derive a and b from a token color.", ko: "디자인 토큰을 무시한다. 코사인 팔레트에는 토큰 색이 없다. 강조에만 쓰거나 a와 b를 토큰 색에서 만든다." },
      { en: "Treating the result as linear: it is designed as display values and looks too dark when used directly as light.", ko: "결과를 linear로 다룬다. 화면 값으로 설계된 것이라 그대로 빛으로 쓰면 너무 어둡다." },
    ],
    credit: "Cosine palettes after Inigo Quilez, \"palettes\" (iquilezles.org/articles/palettes).",
  },

  "color.hueRotate": {
    summary: {
      en: "Rotates the hue in OKLab, keeping lightness and chroma, so a rotated color stays as light as it was.",
      ko: "OKLab에서 색상을 돌린다. 밝기와 채도는 그대로라서 돌린 색도 원래만큼 밝다.",
    },
    signatures: ["vec3 color_hueRotate(vec3 lab, float angle)", "vec3 color_hueRotateLinear(vec3 rgb, float angle)"],
    params: [
      { name: "lab / rgb", range: "OKLab / linear RGB", text: { en: "The color.", ko: "색." } },
      { name: "angle", range: "radians", text: { en: "Rotation; 2π is a full turn.", ko: "회전량. 2π가 한 바퀴." } },
    ],
    returns: { range: "same space as the input", text: { en: "The rotated color; linear results can leave the sRGB gamut slightly.", ko: "돌린 색. linear 결과는 sRGB 색역을 조금 벗어날 수 있다." } },
    ops: { en: "One sin/cos pair (plus two conversions for the linear form)", ko: "sin/cos 1쌍(linear 형태는 변환 2회 추가)" },
    example: {
      kind: "pointwise",
      glsl: glsl`vec3 rgb = below.a > 0.0 ? below.rgb / below.a : vec3(0.0);
return vec4(color_hueRotateLinear(rgb, c.time) * below.a, below.a);`,
    },
    mistakes: [
      { en: "Rotating premultiplied colors: divide by alpha first, or dark edges shift hue differently.", ko: "premultiplied 색을 그대로 돌린다. 먼저 알파로 나누지 않으면 어두운 가장자리의 색상이 다르게 변한다." },
      { en: "Rotating a grey and expecting color: chroma 0 has no hue to turn.", ko: "회색을 돌리고 색이 나오길 기대한다. 채도가 0이면 돌릴 색상이 없다." },
    ],
  },

  "color.blend": {
    summary: {
      en: "The eight layer blend modes in linear RGB, composited source-over. `color_blend` takes and returns premultiplied colors (what flows between layers) and applies each mode to the straight colors, as the W3C compositing spec defines.",
      ko: "linear RGB에서 계산하는 레이어 블렌드 8종과 source-over 합성. `color_blend`는 premultiplied 색(레이어 사이를 흐르는 형태)을 받고 돌려주며, 각 모드는 W3C 합성 명세처럼 straight 색에 적용한다.",
    },
    signatures: [
      "const int COLOR_BLEND_NORMAL = 0, MULTIPLY = 1, SCREEN = 2, OVERLAY = 3, SOFT_LIGHT = 4, ADD = 5, DIFFERENCE = 6, COLOR = 7",
      "vec4 color_blend(vec4 below, vec4 above, int mode)",
      "vec3 color_blendMode(vec3 cb, vec3 cs, int mode)",
    ],
    params: [
      { name: "below, above", range: "premultiplied linear RGBA", text: { en: "Backdrop and source.", ko: "아래(배경)와 위(원본)." } },
      { name: "cb, cs", range: "straight linear RGB", text: { en: "For `color_blendMode`: the mode's function B(cb, cs) alone.", ko: "`color_blendMode`용: 모드 함수 B(cb, cs)만." } },
      { name: "mode", range: "0–7", text: { en: "One of the `COLOR_BLEND_*` constants; a constant argument lets the GLSL compiler drop the other branches.", ko: "`COLOR_BLEND_*` 상수 중 하나. 상수를 넘기면 GLSL 컴파일러가 나머지 분기를 없앤다." } },
    ],
    returns: {
      range: "premultiplied; add may exceed 1",
      text: { en: "Screen, overlay and soft-light clamp their inputs to 0–1 (their formulas assume it); multiply, add and difference keep HDR values. `color` keeps the backdrop's OKLab lightness and takes the source's hue and chroma, a perceptual version of CSS's luma-based mode.", ko: "screen, overlay, soft-light는 입력을 0–1로 자른다(공식이 그 범위를 전제한다). multiply, add, difference는 HDR 값을 유지한다. `color`는 배경의 OKLab 밝기를 두고 원본의 색상과 채도를 가져온다. CSS의 luma 기반 모드를 지각적으로 바꾼 것이다." },
    },
    ops: { en: "Two divisions, the mode (two conversions for `color`), one mix", ko: "나눗셈 2회, 모드 계산(`color`는 변환 2회), mix 1회" },
    example: {
      kind: "pointwise",
      glsl: glsl`vec4 above = vec4(vec3(0.9, 0.5, 0.2) * 0.8, 0.8);
int mode = int(floor(c.uv.x * 8.0));
return color_blend(below, above, mode);`,
    },
    mistakes: [
      { en: "Blending sRGB values: screen and add in sRGB make light too strong and muddy the midtones. Blend linear.", ko: "sRGB 값으로 섞는다. sRGB에서 screen과 add를 하면 빛이 너무 세고 중간톤이 탁해진다. linear에서 섞는다." },
      { en: "Passing straight (not premultiplied) colors to `color_blend`: semi-transparent edges get dark fringes.", ko: "`color_blend`에 premultiplied가 아닌 straight 색을 넘긴다. 반투명 가장자리에 어두운 테두리가 생긴다." },
      { en: "Expecting `color` to match CSS `mix-blend-mode: color` exactly: Pottery's keeps OKLab lightness, which is closer to how it looks.", ko: "`color`가 CSS `mix-blend-mode: color`와 똑같길 기대한다. Pottery는 OKLab 밝기를 유지해 보이는 느낌에 더 가깝다." },
    ],
    credit: "Separable blend formulas from the W3C Compositing and Blending Level 1 specification.",
  },

  "finish.tonemap": {
    summary: {
      en: "Tone mapping: brings light that was added up past 1 back into 0–1 without clipping. Reinhard is the softest, tanh keeps more midtone contrast, ACES is filmic with a gentle toe.",
      ko: "톤 매핑. 더해져서 1을 넘은 빛을 잘라내지 않고 0–1로 되돌린다. Reinhard가 가장 부드럽고, tanh는 중간톤 대비를 더 남기며, ACES는 어두운 쪽이 완만한 필름 느낌이다.",
    },
    signatures: ["vec3 finish_reinhard(vec3 x)", "vec3 finish_tanh(vec3 x)", "vec3 finish_aces(vec3 x)"],
    params: [{ name: "x", range: "linear, ≥ 0", text: { en: "Linear light; scale it by an exposure first.", ko: "linear 빛. 먼저 노출값을 곱한다." } }],
    returns: { range: "0–1 linear", text: { en: "Still linear: the output stage encodes sRGB.", ko: "여전히 linear다. sRGB 인코딩은 출력 단계에서 한다." } },
    ops: { en: "One division (Reinhard), one tanh, or a rational polynomial (ACES)", ko: "나눗셈 1회(Reinhard), tanh 1회, 또는 유리 다항식(ACES)" },
    example: {
      kind: "generator",
      glsl: glsl`vec3 light = vec3(4.0, 2.2, 1.0) * exp(-6.0 * length(coord_aspect(c.uv, c.aspect)));
float third = floor(c.uv.x * 3.0);
vec3 mapped = third < 1.0 ? finish_reinhard(light) : third < 2.0 ? finish_tanh(light) : finish_aces(light);
return vec4(mapped, 1.0);`,
    },
    mistakes: [
      { en: "Tone mapping each layer: map once, after the light has been added up, or bright overlaps flatten.", ko: "레이어마다 톤 매핑한다. 빛을 다 더한 뒤 한 번만 한다. 그렇지 않으면 밝게 겹친 곳이 납작해진다." },
      { en: "Tone mapping sRGB values: the curve then applies twice to the midtones.", ko: "sRGB 값에 톤 매핑한다. 중간톤에 곡선이 두 번 걸린다." },
    ],
    credit: "ACES filmic fit by Krzysztof Narkowicz, \"ACES Filmic Tone Mapping Curve\" (2016, published constants).",
  },

  "finish.dither": {
    summary: {
      en: "The output dither: ±0.5/255 of interleaved gradient noise, added after sRGB encoding so smooth gradients do not band in 8 bits. The compiler adds it to every program's last line; call it yourself only when writing an 8-bit intermediate.",
      ko: "출력 디더. sRGB 인코딩 뒤에 인터리브드 그라디언트 노이즈를 ±0.5/255만큼 더해 8비트에서 부드러운 그라디언트에 띠가 생기지 않게 한다. 컴파일러가 모든 프로그램의 마지막 줄에 넣으므로, 직접 부르는 것은 8비트 중간 버퍼에 쓸 때뿐이다.",
    },
    signatures: ["vec3 finish_dither(vec3 c, vec2 fragCoord)", "vec4 finish_dither(vec4 premultiplied, vec2 fragCoord)"],
    params: [
      { name: "c", range: "0–1 encoded", text: { en: "The value about to be quantized to 8 bits (sRGB or `x/(1+x)` encoded).", ko: "곧 8비트로 양자화될 값(sRGB 또는 `x/(1+x)` 인코딩)." } },
      { name: "fragCoord", range: "device px", text: { en: "`gl_FragCoord.xy`.", ko: "`gl_FragCoord.xy`." } },
    ],
    returns: { range: "c ± 0.5/255", text: { en: "The dithered value; the premultiplied form scales the dither by alpha so transparent pixels stay transparent.", ko: "디더한 값. premultiplied 형태는 디더에 알파를 곱해 투명한 픽셀이 투명하게 남는다." } },
    ops: { en: "One IGN", ko: "IGN 1회" },
    example: {
      kind: "generator",
      glsl: glsl`vec3 lin = vec3(0.02, 0.03, 0.06) * (1.0 - c.uv.y);
vec3 srgb = color_linearToSrgb(lin);
srgb = finish_dither(srgb, gl_FragCoord.xy);
return vec4(color_srgbToLinear(srgb), 1.0);`,
    },
    mistakes: [
      { en: "Dithering linear values: ±0.5/255 in linear is far too much in the shadows and invisible in the highlights. Dither the encoded value.", ko: "linear 값에 디더한다. linear의 ±0.5/255는 어두운 곳에서는 너무 크고 밝은 곳에서는 보이지 않는다. 인코딩한 값에 디더한다." },
      { en: "Using it as grain: it is meant to be invisible. For a visible texture use `finish_grain`.", ko: "그레인으로 쓴다. 디더는 보이지 않아야 한다. 보이는 질감은 `finish_grain`을 쓴다." },
    ],
  },

  "finish.grain": {
    summary: {
      en: "Visible film grain: a per-cell random value, applied in a roughly perceptual space so it reads evenly from shadows to highlights. Change the seed about 24 times a second for moving grain.",
      ko: "눈에 보이는 필름 그레인. 칸마다 난수를 내고, 대략 지각적인 공간에서 적용해 어두운 곳부터 밝은 곳까지 고르게 보인다. 시드를 초당 24번쯤 바꾸면 움직이는 그레인이 된다.",
    },
    signatures: ["float finish_grain(vec2 px, float size, float seed)", "vec3 finish_applyGrain(vec3 linear, float grain, float amount)"],
    params: [
      { name: "px", range: "CSS px", text: { en: "`gl_FragCoord.xy / c.pixelRatio`, so grain keeps its size at any resolution.", ko: "`gl_FragCoord.xy / c.pixelRatio`. 해상도가 달라도 그레인 크기가 같다." } },
      { name: "size", range: "1–4", text: { en: "Grain cell size in CSS px.", ko: "CSS px 단위의 그레인 칸 크기." } },
      { name: "seed", range: "whole numbers", text: { en: "Changes the pattern; `floor(c.time * 24.0)` animates it.", ko: "무늬를 바꾼다. `floor(c.time * 24.0)`이면 움직인다." } },
      { name: "amount", range: "0–0.15", text: { en: "Strength; 0.04–0.08 reads as film.", ko: "세기. 0.04–0.08이면 필름처럼 보인다." } },
    ],
    returns: { range: "grain −0.5…0.5; color linear", text: { en: "The grain value, and the color with grain applied.", ko: "그레인 값과, 그레인을 적용한 색." } },
    ops: { en: "One hash, two square roots", ko: "해시 1회, 제곱근 2회" },
    example: {
      kind: "pointwise",
      glsl: glsl`float g = finish_grain(gl_FragCoord.xy / c.pixelRatio, 1.5, floor(c.time * 24.0) + c.seed);
return vec4(finish_applyGrain(below.rgb, g, 0.06), below.a);`,
    },
    mistakes: [
      { en: "Putting grain inside a T2 field: it is upscaled into blurry blotches. Grain goes in a full-resolution pointwise layer.", ko: "그레인을 T2 필드 안에 넣는다. 확대되어 흐릿한 얼룩이 된다. 그레인은 전체 해상도 pointwise 레이어에 둔다." },
      { en: "Animating the seed with `c.time` directly: a new pattern every frame at 60 fps looks like static, not film.", ko: "시드에 `c.time`을 그대로 넣는다. 60fps로 매 프레임 바뀌면 필름이 아니라 지직거림으로 보인다." },
    ],
  },

  "finish.bayer": {
    summary: {
      en: "Ordered (Bayer) dither thresholds for 2×2, 4×4 or 8×8 matrices: compare a value with it to get a retro, patterned two-tone look.",
      ko: "2×2, 4×4, 8×8 행렬의 순서 디더(Bayer) 임곗값. 값과 비교하면 무늬가 보이는 레트로 2색 룩이 된다.",
    },
    signatures: ["float finish_bayer(vec2 px, int size)"],
    params: [
      { name: "px", range: "pixels", text: { en: "Pixel coordinates; divide by a cell size for chunky pixels.", ko: "픽셀 좌표. 굵은 픽셀을 원하면 칸 크기로 나눈다." } },
      { name: "size", range: "2, 4, 8", text: { en: "Matrix size.", ko: "행렬 크기." } },
    ],
    returns: { range: "(0, 1)", text: { en: "Thresholds (i + 0.5) / size², spread so neighbours differ most.", ko: "임곗값 (i + 0.5) / size². 이웃끼리 가장 다르게 퍼져 있다." } },
    ops: { en: "Up to 3 bit-interleave steps", ko: "비트 섞기 최대 3단계" },
    example: {
      kind: "pointwise",
      glsl: glsl`vec2 cell = floor(gl_FragCoord.xy / max(1.0, floor(3.0 * c.pixelRatio + 0.5)));
float lum = dot(color_linearToSrgb(below.rgb), vec3(0.2126, 0.7152, 0.0722));
float on = step(finish_bayer(cell, 8), lum);
return vec4(mix(vec3(0.02, 0.02, 0.05), vec3(0.6, 1.0, 0.7), on), 1.0);`,
    },
    mistakes: [
      { en: "Comparing with linear luminance: the pattern then looks too dark. Compare in sRGB (perceptual) terms.", ko: "linear 휘도와 비교한다. 무늬가 너무 어둡게 보인다. sRGB(지각) 값으로 비교한다." },
      { en: "Dividing `gl_FragCoord` by a fixed size: on a 2× screen the cells are half as big as intended. Multiply the size by `c.pixelRatio` and round it to whole pixels.", ko: "`gl_FragCoord`를 고정된 크기로 나눈다. 2배 화면에서 칸이 의도의 절반이 된다. 크기에 `c.pixelRatio`를 곱하고 정수 픽셀로 반올림한다." },
    ],
    credit: "Ordered dithering after Bryce Bayer, \"An optimum method for two-level rendition of continuous-tone pictures\" (1973).",
  },

  "finish.halftoneCell": {
    summary: {
      en: "Halftone screens: a rotated grid of cells, each with its center (to sample the tone there) and a dot whose area matches a coverage. Print and comic looks; one screen per channel at different angles gives CMYK.",
      ko: "하프톤 스크린. 회전한 칸 격자에서 칸마다 중심(그곳의 톤을 샘플한다)과, 면적이 덮임 정도와 같은 점을 준다. 인쇄물과 만화 룩. 채널마다 각도가 다른 스크린을 쓰면 CMYK가 된다.",
    },
    signatures: ["vec4 finish_halftoneCell(vec2 px, float size, float angle)", "float finish_halftoneDot(vec2 local, float coverage)"],
    params: [
      { name: "px", range: "pixels", text: { en: "Pixel coordinates (`c.px` or `gl_FragCoord.xy`).", ko: "픽셀 좌표(`c.px` 또는 `gl_FragCoord.xy`)." } },
      { name: "size", range: "4–40", text: { en: "Cell size in the units of px.", ko: "px 단위의 칸 크기." } },
      { name: "angle", range: "radians", text: { en: "Screen angle; 15°, 75°, 0°, 45° are the classic CMYK set.", ko: "스크린 각도. 15°, 75°, 0°, 45°가 고전적인 CMYK 조합이다." } },
      { name: "coverage", range: "0–1", text: { en: "Ink share of the cell; 1 − lightness for dark dots on paper.", ko: "칸에서 잉크가 차지하는 비율. 종이 위 어두운 점이라면 1 − 밝기." } },
    ],
    returns: { range: "cell: xy −0.5…0.5, zw px; dot 0–1", text: { en: "Cell: position inside the cell and the cell center in px. Dot: antialiased ink coverage.", ko: "칸: 칸 안의 위치와 px 단위의 칸 중심. 점: 안티에일리어싱된 잉크 덮임." } },
    ops: { en: "Two rotations, one sqrt, one aastep", ko: "회전 2회, sqrt 1회, aastep 1회" },
    example: {
      kind: "generator",
      glsl: glsl`vec4 cell = finish_halftoneCell(c.px, 10.0, 0.26);
float tone = noise_fbm(cell.zw / c.res.y * 3.0, 3);
float ink = finish_halftoneDot(cell.xy, 1.0 - tone);
return vec4(mix(vec3(0.96, 0.94, 0.9), vec3(0.1, 0.1, 0.2), ink), 1.0);`,
    },
    mistakes: [
      { en: "Sampling the tone at the pixel instead of the cell center: dots get ragged edges that follow the image.", ko: "칸 중심이 아니라 픽셀에서 톤을 샘플한다. 점 가장자리가 이미지를 따라 들쭉날쭉해진다." },
      { en: "Setting the radius from coverage linearly: mid-greys come out too light; this chunk matches area, not radius.", ko: "덮임 정도로 반지름을 선형으로 정한다. 중간 회색이 너무 밝게 나온다. 이 조각은 반지름이 아니라 면적을 맞춘다." },
    ],
  },

  "finish.vignette": {
    summary: {
      en: "An elliptical vignette that follows the canvas shape: a multiplier that darkens (or fades) toward the corners.",
      ko: "캔버스 모양을 따르는 타원 비네트. 모서리 쪽으로 어둡게(또는 흐리게) 하는 곱셈 계수.",
    },
    signatures: ["float finish_vignette(vec2 uv, float radius, float softness)"],
    params: [
      { name: "uv", range: "0–1", text: { en: "Canvas uv.", ko: "캔버스 uv." } },
      { name: "radius", range: "0–1.5", text: { en: "Where darkening starts: 1 touches the edge midpoints, 1.41 the corners.", ko: "어두워지기 시작하는 곳. 1이면 변의 가운데, 1.41이면 모서리에 닿는다." } },
      { name: "softness", range: "> 0", text: { en: "Width of the falloff.", ko: "감쇠 폭." } },
    ],
    returns: { range: "0–1", text: { en: "1 in the middle, 0 past radius + softness.", ko: "가운데는 1, radius + softness 밖은 0." } },
    ops: { en: "One length, one smoothstep", ko: "length 1회, smoothstep 1회" },
    example: {
      kind: "pointwise",
      glsl: glsl`float v = finish_vignette(c.uv, 0.6, 0.8);
return vec4(below.rgb * mix(0.35, 1.0, v), below.a);`,
    },
    mistakes: [
      { en: "Multiplying straight to 0: corners go pitch black on light themes. Mix toward a floor, e.g. `mix(0.35, 1.0, v)`.", ko: "그대로 0까지 곱한다. 밝은 테마에서 모서리가 새까매진다. `mix(0.35, 1.0, v)`처럼 바닥값을 둔다." },
      { en: "Applying it to alpha in a premultiplied color without the rgb: scale all four channels together.", ko: "premultiplied 색에서 rgb는 두고 알파에만 곱한다. 네 채널을 함께 곱한다." },
    ],
  },

  "finish.edgeFade": {
    summary: {
      en: "Fades the effect out toward chosen edges, so a canvas blends into the page instead of ending in a hard line.",
      ko: "정한 가장자리 쪽으로 효과를 흐리게 사라지게 해, 캔버스가 딱 잘린 선 대신 페이지에 녹아들게 한다.",
    },
    signatures: ["float finish_edgeFade(vec2 uv, vec4 widths)"],
    params: [
      { name: "uv", range: "0–1", text: { en: "Canvas uv.", ko: "캔버스 uv." } },
      { name: "widths", range: "0–0.5 each", text: { en: "Fade width per edge in CSS order: top, right, bottom, left. 0 keeps that edge hard.", ko: "CSS 순서(위, 오른쪽, 아래, 왼쪽)의 가장자리별 흐림 폭. 0이면 그 가장자리는 딱딱하게 남는다." } },
    ],
    returns: { range: "0–1", text: { en: "A multiplier for the premultiplied color.", ko: "premultiplied 색에 곱하는 계수." } },
    ops: { en: "Four smoothsteps", ko: "smoothstep 4회" },
    example: {
      kind: "pointwise",
      glsl: glsl`return below * finish_edgeFade(c.uv, vec4(0.0, 0.0, 0.3, 0.0));`,
    },
    mistakes: [
      { en: "Fading only rgb: the canvas still covers the page; with premultiplied colors multiply alpha too.", ko: "rgb만 흐리게 한다. 캔버스가 여전히 페이지를 가린다. premultiplied 색이면 알파도 곱한다." },
      { en: "Fading in uv on a very wide canvas: the side fades look much wider than the top one; scale widths by the aspect.", ko: "아주 넓은 캔버스에서 uv로 흐린다. 양옆의 흐림이 위쪽보다 훨씬 넓어 보인다. 폭을 종횡비로 보정한다." },
    ],
  },

  "finish.applyReveal": {
    summary: {
      en: "Applies the intro reveal (`c.reveal`, 0→1): fading in, growing from the center, or rising from the bottom, with a soft edge. The compiler calls it for a generator that declares `reveal`; call it yourself in the other kinds, or in a generator that declares `reveal: \"none\"`.",
      ko: "인트로 reveal(`c.reveal`, 0→1)을 적용한다. 서서히 나타나기, 가운데서 커지기, 아래에서 차오르기 중 하나이고 경계는 부드럽다. `reveal`을 선언한 generator에는 컴파일러가 부른다. 다른 종류나 `reveal: \"none\"`인 generator에서는 직접 부른다.",
    },
    signatures: [
      "const int FINISH_REVEAL_NONE = 0, ALPHA = 1, RADIUS = 2, HEIGHT = 3",
      "vec4 finish_applyReveal(vec4 premultiplied, float reveal, int mode, vec2 uv, float aspect)",
    ],
    params: [
      { name: "premultiplied", range: "premultiplied RGBA", text: { en: "The layer's color.", ko: "레이어의 색." } },
      { name: "reveal", range: "0–1", text: { en: "`c.reveal`; already eased by the runtime.", ko: "`c.reveal`. 런타임이 이미 이징을 적용했다." } },
      { name: "mode", range: "0–3", text: { en: "Matches `reveal` in `defineEffect`: none, alpha, radius, height.", ko: "`defineEffect`의 `reveal`과 같다. none, alpha, radius, height." } },
      { name: "uv, aspect", range: "0–1, > 0", text: { en: "`c.uv`, `c.aspect`.", ko: "`c.uv`, `c.aspect`." } },
    ],
    returns: { range: "premultiplied RGBA", text: { en: "Fully hidden at 0, untouched at 1.", ko: "0이면 완전히 숨고, 1이면 그대로다." } },
    ops: { en: "One length and one smoothstep at most", ko: "최대 length 1회, smoothstep 1회" },
    example: {
      kind: "pointwise",
      glsl: glsl`float r = fract(c.time * 0.25);
return finish_applyReveal(below, r, FINISH_REVEAL_RADIUS, c.uv, c.aspect);`,
    },
    mistakes: [
      { en: "Calling it in a generator that declares `reveal`: the compiler already applies that reveal, and reading `c.reveal` there is a compile error.", ko: "`reveal`을 선언한 generator에서 부른다. 컴파일러가 이미 적용하므로, 거기서 `c.reveal`을 읽으면 컴파일 오류다." },
      { en: "Easing `c.reveal` again: the runtime eases it already; a second ease makes the start sluggish.", ko: "`c.reveal`에 이징을 또 건다. 런타임이 이미 했으므로 두 번 하면 시작이 굼떠진다." },
      { en: "Revealing only rgb: the hidden part still blocks the page behind; multiply all four channels (this chunk does).", ko: "rgb만 드러낸다. 숨은 부분이 여전히 뒤의 페이지를 가린다. 네 채널을 모두 곱한다(이 조각은 그렇게 한다)." },
    ],
  },

  "composite.mipBloom": {
    summary: {
      en: "Cheap bloom: four reads of a mipmapped field at LOD 2–5, each level weighing √2 times the one before it (0.14, 0.20, 0.28, 0.39). No blur passes; the field needs mipmaps, which the runtime builds for a gather's input only when the effect's own code calls `textureLod`.",
      ko: "싼 블룸. 밉맵이 있는 필드를 LOD 2–5에서 네 번 읽고, 단계마다 앞 단계의 √2배로 무게를 준다(0.14, 0.20, 0.28, 0.39). 블러 패스가 없다. 필드에는 밉맵이 있어야 하는데, 런타임은 효과 자신의 코드가 `textureLod`를 부를 때만 gather의 입력에 밉맵을 만든다.",
    },
    signatures: ["vec3 composite_mipBloom(sampler2D field, vec2 uv)"],
    params: [
      { name: "field", range: "mipmapped, linear filtering", text: { en: "A gather's `below`: the layers below it, drawn at the canvas's resolution (the runtime has no half-resolution input for a gather). LOD 2–5 there are blurs 4 to 32 device px wide; the catalog's `bloom` reads one level higher, LOD 3–6, for the reach a half-resolution field's 2–5 would have.", ko: "gather의 `below`. 아래 레이어를 캔버스 해상도로 그린 것이다(런타임에 gather용 절반 해상도 입력은 없다). 여기서 LOD 2–5는 폭 4–32 디바이스 px의 블러다. 카탈로그의 `bloom`은 한 단계 위인 LOD 3–6을 읽어, 절반 해상도 필드의 2–5와 같은 거리까지 번지게 한다." } },
      { name: "uv", range: "0–1", text: { en: "Canvas uv.", ko: "캔버스 uv." } },
    ],
    returns: { range: "linear, ≥ 0", text: { en: "The glow, to add (times an intensity) on top of the sharp image before tone mapping.", ko: "글로우. 톤 매핑 전에 선명한 이미지 위에 (세기를 곱해) 더한다." } },
    ops: { en: "Four texture reads", ko: "텍스처 읽기 4회" },
    example: {
      kind: "gather",
      glsl: glsl`vec3 sharp = textureLod(below, c.uv, 0.0).rgb;
vec3 glow = composite_mipBloom(below, c.uv);
return vec4(finish_reinhard(sharp + 1.5 * glow), 1.0);`,
    },
    mistakes: [
      { en: "Calling only this chunk: the compiler looks for `textureLod` in the effect's own code to give `below` mipmaps, and does not see the call inside the chunk. Without them every LOD reads level 0 and the bloom is just a brighter copy. Read the sharp image with `textureLod(below, c.uv, 0.0)`.", ko: "이 조각만 호출한다. 컴파일러는 효과 자신의 코드에서 `textureLod`를 찾아 `below`에 밉맵을 주고, 조각 안의 호출은 보지 못한다. 밉맵이 없으면 모든 LOD가 0레벨을 읽어 블룸이 그냥 밝은 복사본이 된다. 선명한 이미지를 `textureLod(below, c.uv, 0.0)`로 읽는다." },
      { en: "Blooming the whole image: everything glows and contrast drops. A gather cannot threshold its input before the mipmaps are built, so threshold the glow this returns, as `bloom` does.", ko: "이미지 전체를 블룸한다. 모든 것이 빛나고 대비가 떨어진다. gather는 밉맵을 만들기 전에 입력에 임곗값을 걸 수 없으므로, `bloom`처럼 이 조각이 돌려준 글로우에 임곗값을 건다." },
    ],
    tier: { en: "T2: a mipmapped input is an extra pass and its mipmaps are rebuilt every frame the layers below change. On SwiftShader at 1280×720 the mipmaps of a full-resolution float texture cost about 10× the baseline and each read of the mip chain 5–6×.", ko: "T2: 밉맵 입력은 패스가 하나 더 들고, 아래 레이어가 바뀌는 프레임마다 밉맵을 다시 만든다. SwiftShader 1280×720에서 전체 해상도 float 텍스처의 밉맵이 기준의 약 10배, 밉 체인 읽기 하나가 5–6배다." },
    credit: "Bloom from a chain of downsampled levels after Jorge Jimenez, \"Next Generation Post Processing in Call of Duty: Advanced Warfare\", SIGGRAPH 2014. The weights are Pottery's own rule (a factor of √2 per level, normalized).",
  },

  "composite.bicubicUp": {
    summary: {
      en: "Smooth upsampling of a low-resolution field with a cubic B-spline in four bilinear reads: no blocky pixels and no ringing when a 0.5× or 0.35× field is stretched to the canvas.",
      ko: "저해상도 필드를 3차 B-spline으로 부드럽게 확대한다. 쌍선형 읽기 4회로 끝난다. 0.5배나 0.35배 필드를 캔버스 크기로 늘여도 계단도 링잉도 없다.",
    },
    signatures: ["vec4 composite_bicubicUp(sampler2D tex, vec2 uv)"],
    params: [
      { name: "tex", range: "linear filtering", text: { en: "The low-resolution field; it must use LINEAR filtering. Level 0 is read even when it has mipmaps.", ko: "저해상도 필드. LINEAR 필터링이어야 한다. 밉맵이 있어도 0레벨을 읽는다." } },
      { name: "uv", range: "0–1", text: { en: "Canvas uv.", ko: "캔버스 uv." } },
    ],
    returns: { range: "within the field's range", text: { en: "The filtered value; slightly softer than the field, never sharper.", ko: "필터링한 값. 필드보다 살짝 부드럽고, 더 선명해지지는 않는다." } },
    ops: { en: "Four texture reads and the weights", ko: "텍스처 읽기 4회와 가중치 계산" },
    example: {
      kind: "gather",
      glsl: glsl`return composite_bicubicUp(below, c.uv);`,
    },
    mistakes: [
      { en: "Sampling a NEAREST texture: the four reads collapse to texels and the result is blocky.", ko: "NEAREST 텍스처를 샘플한다. 네 번의 읽기가 텍셀 하나로 뭉쳐 계단이 진다." },
      { en: "Using it for full-resolution input: it only blurs; plain `texture` is right at 1×.", ko: "전체 해상도 입력에 쓴다. 흐려지기만 한다. 1배에서는 그냥 `texture`가 맞다." },
    ],
    credit:
      "Written from the published method: cubic B-spline filtering in four bilinear reads, Sigg & Hadwiger, \"Fast Third-Order Texture Filtering\", GPU Gems 2, ch. 20 (2005); the same pairing of weights is described by Ruijters, ter Haar Romeny & Suetens, \"Efficient GPU-Based Texture Interpolation using Uniform B-Splines\", Journal of Graphics Tools 13(4), 2008. The weights are the uniform cubic B-spline's basis functions; no code was taken from either.",
  },

  "composite.encodeHdr8": {
    summary: {
      en: "Stores light above 1 in an 8-bit buffer as x/(1+x) and reads it back: the fallback when float render targets are missing.",
      ko: "1을 넘는 빛을 8비트 버퍼에 x/(1+x)로 저장하고 다시 읽는다. float 렌더 타깃이 없을 때의 대안이다.",
    },
    signatures: ["vec4 composite_encodeHdr8(vec4 c)", "vec4 composite_decodeHdr8(vec4 e)"],
    params: [
      { name: "c", range: "linear, ≥ 0", text: { en: "Light to store; alpha passes through.", ko: "저장할 빛. 알파는 그대로 지난다." } },
      { name: "e", range: "0–1", text: { en: "A value read from the 8-bit buffer.", ko: "8비트 버퍼에서 읽은 값." } },
    ],
    returns: { range: "encode 0–1; decode 0–249", text: { en: "Decode caps at 249 (0.996 encoded) so a full-white texel does not become infinite.", ko: "decode는 249(인코딩 0.996)에서 멈춰, 완전한 흰 텍셀이 무한대가 되지 않는다." } },
    ops: { en: "One division", ko: "나눗셈 1회" },
    example: {
      kind: "gather",
      glsl: glsl`vec4 hdr = composite_decodeHdr8(texture(below, c.uv));
return composite_encodeHdr8(hdr * 1.2);`,
    },
    mistakes: [
      { en: "Writing the encoded value without dither: 8 bits of x/(1+x) band in dark areas. Dither (`finish_dither`) before the write.", ko: "디더 없이 인코딩한 값을 쓴다. x/(1+x)의 8비트는 어두운 곳에서 띠가 생긴다. 쓰기 전에 디더(`finish_dither`)한다." },
      { en: "Filtering or mipmapping the encoded buffer and decoding after: the average of encoded values is darker than the encoded average.", ko: "인코딩한 버퍼를 필터링하거나 밉맵한 뒤 디코딩한다. 인코딩 값의 평균은 평균의 인코딩보다 어둡다." },
    ],
  },
};

function build(id: ChunkId): ChunkDoc {
  const { ops, ...doc } = WRITTEN[id];
  return { ...doc, cost: { ops, ...COSTS[id] } };
}

/** Every standard chunk's documentation by id. */
export const DOCS = Object.fromEntries((Object.keys(WRITTEN) as ChunkId[]).map((id) => [id, build(id)])) as Record<ChunkId, ChunkDoc>;
