import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Color: OKLab ↔ linear ↔ sRGB, ramps, palettes, hue rotation and the eight blend modes. Gradients mix in
 * OKLab, light adds in linear RGB, output is sRGB; the CPU side is `runtime/color.ts`.
 */
export const color = {
  "color.oklab": {
    deps: [],
    glsl: glsl`
float color_srgbToLinear(float c) {
  return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4);
}
vec3 color_srgbToLinear(vec3 c) {
  return vec3(color_srgbToLinear(c.r), color_srgbToLinear(c.g), color_srgbToLinear(c.b));
}

float color_linearToSrgb(float c) {
  c = max(c, 0.0);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * pow(c, 1.0 / 2.4) - 0.055;
}
vec3 color_linearToSrgb(vec3 c) {
  return vec3(color_linearToSrgb(c.r), color_linearToSrgb(c.g), color_linearToSrgb(c.b));
}

// Each mat3 below is written with the matrix rows as its columns, and applied as v * M.
const mat3 COLOR_LINEAR_TO_LMS = mat3(
  0.4122214708, 0.5363325363, 0.0514459929,
  0.2119034982, 0.6806995451, 0.1073969566,
  0.0883024619, 0.2817188376, 0.6299787005);
const mat3 COLOR_LMS_TO_OKLAB = mat3(
  0.2104542553, 0.7936177850, -0.0040720468,
  1.9779984951, -2.4285922050, 0.4505937099,
  0.0259040371, 0.7827717662, -0.8086757660);
const mat3 COLOR_OKLAB_TO_LMS = mat3(
  1.0, 0.3963377774, 0.2158037573,
  1.0, -0.1055613458, -0.0638541728,
  1.0, -0.0894841775, -1.2914855480);
const mat3 COLOR_LMS_TO_LINEAR = mat3(
  4.0767416621, -3.3077115913, 0.2309699292,
  -1.2684380046, 2.6097574011, -0.3413193965,
  -0.0041960863, -0.7034186147, 1.7076147010);

vec3 color_linearToOklab(vec3 rgb) {
  vec3 lms = rgb * COLOR_LINEAR_TO_LMS;
  lms = sign(lms) * pow(abs(lms), vec3(1.0 / 3.0));
  return lms * COLOR_LMS_TO_OKLAB;
}

vec3 color_oklabToLinear(vec3 lab) {
  vec3 lms = lab * COLOR_OKLAB_TO_LMS;
  return (lms * lms * lms) * COLOR_LMS_TO_LINEAR;
}

vec3 color_srgbToOklab(vec3 srgb) { return color_linearToOklab(color_srgbToLinear(srgb)); }
vec3 color_oklabToSrgb(vec3 lab) { return color_linearToSrgb(color_oklabToLinear(lab)); }

vec3 color_oklabToOklch(vec3 lab) { return vec3(lab.x, length(lab.yz), atan(lab.z, lab.y)); }
vec3 color_oklchToOklab(vec3 lch) { return vec3(lch.x, lch.y * cos(lch.z), lch.y * sin(lch.z)); }
`,
    doc: {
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
  },

  "color.ramp": {
    deps: ["color.oklab"],
    glsl: glsl`
vec3 color_ramp(float t, vec4 stops[8], int count, bool stepped) {
  vec3 col = stops[0].xyz;
  for (int i = 1; i < 8; i++) {
    if (i >= count) break;
    vec4 a = stops[i - 1];
    vec4 b = stops[i];
    if (stepped) {
      col = t >= b.w ? b.xyz : col;
    } else {
      float k = clamp((t - a.w) / max(b.w - a.w, 1e-6), 0.0, 1.0);
      col = t >= a.w ? mix(a.xyz, b.xyz, k) : col;
    }
  }
  return col;
}

vec3 color_rampLch(float t, vec4 stops[8], int count) {
  return color_oklchToOklab(color_ramp(t, stops, count, false));
}
`,
    doc: {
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
  },

  "color.cosinePalette": {
    deps: [],
    glsl: glsl`
vec3 color_cosinePalette(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
  return a + b * cos(6.28318531 * (c * t + d));
}
`,
    doc: {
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
  },

  "color.hueRotate": {
    deps: ["color.oklab"],
    glsl: glsl`
vec3 color_hueRotate(vec3 lab, float angle) {
  float s = sin(angle), k = cos(angle);
  return vec3(lab.x, k * lab.y - s * lab.z, s * lab.y + k * lab.z);
}

vec3 color_hueRotateLinear(vec3 rgb, float angle) {
  return color_oklabToLinear(color_hueRotate(color_linearToOklab(rgb), angle));
}
`,
    doc: {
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
  },

  "color.blend": {
    deps: ["color.oklab"],
    glsl: glsl`
const int COLOR_BLEND_NORMAL = 0;
const int COLOR_BLEND_MULTIPLY = 1;
const int COLOR_BLEND_SCREEN = 2;
const int COLOR_BLEND_OVERLAY = 3;
const int COLOR_BLEND_SOFT_LIGHT = 4;
const int COLOR_BLEND_ADD = 5;
const int COLOR_BLEND_DIFFERENCE = 6;
const int COLOR_BLEND_COLOR = 7;

vec3 color_blendMode(vec3 cb, vec3 cs, int mode) {
  if (mode == COLOR_BLEND_MULTIPLY) return cb * cs;
  if (mode == COLOR_BLEND_ADD) return cb + cs;
  if (mode == COLOR_BLEND_DIFFERENCE) return abs(cb - cs);
  if (mode == COLOR_BLEND_COLOR) {
    vec3 lb = color_linearToOklab(cb);
    vec3 ls = color_linearToOklab(cs);
    return max(color_oklabToLinear(vec3(lb.x, ls.yz)), 0.0);
  }
  // The remaining modes are defined on 0–1.
  vec3 b = clamp(cb, 0.0, 1.0);
  vec3 s = clamp(cs, 0.0, 1.0);
  if (mode == COLOR_BLEND_SCREEN) return b + s - b * s;
  if (mode == COLOR_BLEND_OVERLAY) {
    return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b));
  }
  if (mode == COLOR_BLEND_SOFT_LIGHT) {
    vec3 d = mix(((16.0 * b - 12.0) * b + 4.0) * b, sqrt(b), step(0.25, b));
    return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (d - b), step(0.5, s));
  }
  return cs;
}

vec4 color_blend(vec4 below, vec4 above, int mode) {
  vec3 cb = below.rgb / max(below.a, 1e-6);
  vec3 cs = above.rgb / max(above.a, 1e-6);
  vec3 mixed = (1.0 - below.a) * cs + below.a * color_blendMode(cb, cs, mode);
  return vec4(above.a * mixed + (1.0 - above.a) * below.rgb, above.a + below.a * (1.0 - above.a));
}
`,
    doc: {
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
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
