import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/** Finishing: tone mapping, dither, grain, ordered dither, halftone, vignette, edge fades and the intro reveal. */
export const finish = {
  "finish.tonemap": {
    deps: [],
    glsl: glsl`
vec3 finish_reinhard(vec3 x) {
  x = max(x, 0.0);
  return x / (1.0 + x);
}

vec3 finish_tanh(vec3 x) {
  // Clamped first: some drivers compute tanh through exp and overflow to NaN for large inputs.
  return tanh(clamp(x, 0.0, 10.0));
}

vec3 finish_aces(vec3 x) {
  x = max(x, 0.0);
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
`,
    doc: {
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
  },

  "finish.dither": {
    deps: ["noise.ign"],
    glsl: glsl`
vec3 finish_dither(vec3 c, vec2 fragCoord) {
  return c + (noise_ign(fragCoord) - 0.5) / 255.0;
}

vec4 finish_dither(vec4 premultiplied, vec2 fragCoord) {
  return vec4(premultiplied.rgb + (noise_ign(fragCoord) - 0.5) / 255.0 * premultiplied.a, premultiplied.a);
}
`,
    doc: {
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
  },

  "finish.grain": {
    deps: ["noise.hash"],
    glsl: glsl`
float finish_grain(vec2 px, float size, float seed) {
  return noise_hash33(ivec3(ivec2(floor(px / max(size, 1.0))), int(seed))).x - 0.5;
}

vec3 finish_applyGrain(vec3 linear, float grain, float amount) {
  // In a square-root (roughly perceptual) space, so grain is as visible in shadows as in highlights.
  vec3 s = sqrt(max(linear, 0.0)) + grain * amount;
  s = max(s, 0.0);
  return s * s;
}
`,
    doc: {
      summary: {
        en: "Visible film grain: a per-cell random value, applied in a roughly perceptual space so it reads evenly from shadows to highlights. Change the seed about 24 times a second for moving grain.",
        ko: "눈에 보이는 필름 그레인. 칸마다 난수를 내고, 대략 지각적인 공간에서 적용해 어두운 곳부터 밝은 곳까지 고르게 보인다. 시드를 초당 24번쯤 바꾸면 움직이는 그레인이 된다.",
      },
      signatures: ["float finish_grain(vec2 px, float size, float seed)", "vec3 finish_applyGrain(vec3 linear, float grain, float amount)"],
      params: [
        { name: "px", range: "device px", text: { en: "`gl_FragCoord.xy`, so grain stays at pixel scale.", ko: "`gl_FragCoord.xy`. 그레인이 픽셀 크기를 유지한다." } },
        { name: "size", range: "1–4", text: { en: "Grain cell size in device pixels.", ko: "장치 픽셀 단위의 그레인 칸 크기." } },
        { name: "seed", range: "whole numbers", text: { en: "Changes the pattern; `floor(c.time * 24.0)` animates it.", ko: "무늬를 바꾼다. `floor(c.time * 24.0)`이면 움직인다." } },
        { name: "amount", range: "0–0.15", text: { en: "Strength; 0.04–0.08 reads as film.", ko: "세기. 0.04–0.08이면 필름처럼 보인다." } },
      ],
      returns: { range: "grain −0.5…0.5; color linear", text: { en: "The grain value, and the color with grain applied.", ko: "그레인 값과, 그레인을 적용한 색." } },
      ops: { en: "One hash, two square roots", ko: "해시 1회, 제곱근 2회" },
      example: {
        kind: "pointwise",
        glsl: glsl`float g = finish_grain(gl_FragCoord.xy, 1.5, floor(c.time * 24.0) + c.seed);
return vec4(finish_applyGrain(below.rgb, g, 0.06), below.a);`,
      },
      mistakes: [
        { en: "Putting grain inside a T2 field: it is upscaled into blurry blotches. Grain goes in a full-resolution pointwise layer.", ko: "그레인을 T2 필드 안에 넣는다. 확대되어 흐릿한 얼룩이 된다. 그레인은 전체 해상도 pointwise 레이어에 둔다." },
        { en: "Animating the seed with `c.time` directly: a new pattern every frame at 60 fps looks like static, not film.", ko: "시드에 `c.time`을 그대로 넣는다. 60fps로 매 프레임 바뀌면 필름이 아니라 지직거림으로 보인다." },
      ],
    },
  },

  "finish.bayer": {
    deps: [],
    glsl: glsl`
float finish_bayer(vec2 px, int size) {
  uvec2 p = uvec2(floor(px));
  int levels = size >= 8 ? 3 : (size >= 4 ? 2 : 1);
  uint v = 0u;
  for (int k = 0; k < 3; k++) {
    if (k >= levels) break;
    uvec2 b = (p >> uint(k)) & 1u;
    v = v * 4u + (((b.x ^ b.y) << 1u) | b.y);
  }
  return (float(v) + 0.5) / float(1 << (2 * levels));
}
`,
    doc: {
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
        glsl: glsl`vec2 cell = floor(gl_FragCoord.xy / 3.0);
float lum = dot(color_linearToSrgb(below.rgb), vec3(0.2126, 0.7152, 0.0722));
float on = step(finish_bayer(cell, 8), lum);
return vec4(mix(vec3(0.02, 0.02, 0.05), vec3(0.6, 1.0, 0.7), on), 1.0);`,
      },
      mistakes: [
        { en: "Comparing with linear luminance: the pattern then looks too dark. Compare in sRGB (perceptual) terms.", ko: "linear 휘도와 비교한다. 무늬가 너무 어둡게 보인다. sRGB(지각) 값으로 비교한다." },
        { en: "Using CSS px for chunky pixels on a 2× screen: cells become half as big as intended. Use device px (`gl_FragCoord`).", ko: "2배 화면에서 CSS px로 굵은 픽셀을 만든다. 칸이 의도의 절반이 된다. 장치 px(`gl_FragCoord`)를 쓴다." },
      ],
      credit: "Ordered dithering after Bryce Bayer, \"An optimum method for two-level rendition of continuous-tone pictures\" (1973).",
    },
  },

  "finish.halftoneCell": {
    deps: ["coord.rotate2", "sdf.aastep"],
    glsl: glsl`
vec4 finish_halftoneCell(vec2 px, float size, float angle) {
  vec2 q = coord_rotate2(px, -angle) / size;
  vec2 cell = floor(q) + 0.5;
  return vec4(q - cell, coord_rotate2(cell * size, angle));
}

float finish_halftoneDot(vec2 local, float coverage) {
  float r = sqrt(clamp(coverage, 0.0, 1.0) / 3.14159265);
  return 1.0 - sdf_aastep(r, length(local));
}
`,
    doc: {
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
  },

  "finish.vignette": {
    deps: [],
    glsl: glsl`
float finish_vignette(vec2 uv, float radius, float softness) {
  float d = length((uv - 0.5) * 2.0);
  return 1.0 - smoothstep(radius, radius + max(softness, 1e-4), d);
}
`,
    doc: {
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
  },

  "finish.edgeFade": {
    deps: [],
    glsl: glsl`
float finish_edgeFade(vec2 uv, vec4 widths) {
  // widths: top, right, bottom, left, in uv, like CSS.
  vec4 w = max(widths, vec4(1e-5));
  return smoothstep(0.0, w.x, 1.0 - uv.y) * smoothstep(0.0, w.y, 1.0 - uv.x)
       * smoothstep(0.0, w.z, uv.y) * smoothstep(0.0, w.w, uv.x);
}
`,
    doc: {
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
  },

  "finish.applyReveal": {
    deps: ["coord.aspect"],
    glsl: glsl`
const int FINISH_REVEAL_NONE = 0;
const int FINISH_REVEAL_ALPHA = 1;
const int FINISH_REVEAL_RADIUS = 2;
const int FINISH_REVEAL_HEIGHT = 3;

vec4 finish_applyReveal(vec4 premultiplied, float reveal, int mode, vec2 uv, float aspect) {
  if (mode == FINISH_REVEAL_NONE) return premultiplied;
  float r = clamp(reveal, 0.0, 1.0);
  float m = r;
  if (mode == FINISH_REVEAL_RADIUS) {
    float corner = 0.5 * length(vec2(aspect, 1.0) / min(aspect, 1.0));
    float edge = r * (corner + 0.15);
    m = 1.0 - smoothstep(edge - 0.15, edge, length(coord_aspect(uv, aspect)));
  } else if (mode == FINISH_REVEAL_HEIGHT) {
    float edge = r * 1.15;
    m = 1.0 - smoothstep(edge - 0.15, edge, uv.y);
  }
  return premultiplied * m;
}
`,
    doc: {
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
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
