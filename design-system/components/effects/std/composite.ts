import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/** Compositing between passes: mip bloom, B-spline upsampling of low-resolution fields, HDR in 8 bits. */
export const composite = {
  "composite.mipBloom": {
    deps: [],
    glsl: glsl`
vec3 composite_mipBloom(sampler2D field, vec2 uv) {
  // LOD 2 to 5. Each level is twice as wide as the one before and weighs sqrt(2) times as much: between equal
  // weights (a flat halo) and doubling (nearly all of the glow in the widest level). Normalized: 1, sqrt(2), 2 and
  // 2 sqrt(2) over their sum, 3 + 3 sqrt(2).
  return 0.13807 * textureLod(field, uv, 2.0).rgb
       + 0.19526 * textureLod(field, uv, 3.0).rgb
       + 0.27614 * textureLod(field, uv, 4.0).rgb
       + 0.39053 * textureLod(field, uv, 5.0).rgb;
}
`,
    doc: {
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
  },

  "composite.bicubicUp": {
    deps: [],
    glsl: glsl`
// The cubic B-spline with evenly spaced knots over the 4 x 4 texels around the sample, on both axes at once. At fraction t between
// two texel centres the four texels of an axis weigh (1-t)^3/6, 2/3 - t^2(2-t)/2, 2/3 - (1-t)^2(1+t)/2 and
// t^3/6. A bilinear read between two neighbouring texels returns their weighted mean, so each pair of texels
// needs one read: placed between the two in proportion to their weights, and weighted by their sum.
vec4 composite_bicubicUp(sampler2D tex, vec2 uv) {
  vec2 texels = vec2(textureSize(tex, 0));
  vec2 at = uv * texels - 0.5;
  vec2 below = floor(at);
  vec2 t = at - below;
  vec2 s = 1.0 - t;
  vec2 nearOuter = s * s * s / 6.0;
  vec2 farOuter = t * t * t / 6.0;
  // The far pair's share of each axis; the near pair has the rest.
  vec2 farShare = farOuter + 2.0 / 3.0 - 0.5 * s * s * (1.0 + t);
  vec2 near = (below + 0.5 - nearOuter / (1.0 - farShare)) / texels;
  vec2 far = (below + 1.5 + farOuter / farShare) / texels;
  vec4 lower = mix(textureLod(tex, near, 0.0), textureLod(tex, vec2(far.x, near.y), 0.0), farShare.x);
  vec4 upper = mix(textureLod(tex, vec2(near.x, far.y), 0.0), textureLod(tex, far, 0.0), farShare.x);
  return mix(lower, upper, farShare.y);
}
`,
    doc: {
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
  },

  "composite.encodeHdr8": {
    deps: [],
    glsl: glsl`
vec4 composite_encodeHdr8(vec4 c) {
  vec3 x = max(c.rgb, 0.0);
  return vec4(x / (1.0 + x), c.a);
}

vec4 composite_decodeHdr8(vec4 e) {
  vec3 y = min(e.rgb, 0.996);
  return vec4(y / (1.0 - y), e.a);
}
`,
    doc: {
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
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
