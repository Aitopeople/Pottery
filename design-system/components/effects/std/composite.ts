import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/** Compositing between passes: mip bloom, B-spline upsampling of low-resolution fields, HDR in 8 bits. */
export const composite = {
  "composite.mipBloom": {
    deps: [],
    glsl: glsl`
vec3 composite_mipBloom(sampler2D field, vec2 uv) {
  return 0.15 * textureLod(field, uv, 2.0).rgb
       + 0.20 * textureLod(field, uv, 3.0).rgb
       + 0.30 * textureLod(field, uv, 4.0).rgb
       + 0.35 * textureLod(field, uv, 5.0).rgb;
}
`,
    doc: {
      summary: {
        en: "Cheap bloom: four reads of a mipmapped field at LOD 2–5, weighted toward the widest. No blur passes; the field needs `generateMipmap` after it renders.",
        ko: "싼 블룸. 밉맵이 있는 필드를 LOD 2–5에서 네 번 읽고 넓은 쪽에 무게를 준다. 블러 패스가 없다. 필드는 그린 뒤 `generateMipmap`이 필요하다.",
      },
      signatures: ["vec3 composite_mipBloom(sampler2D field, vec2 uv)"],
      params: [
        { name: "field", range: "mipmapped, linear filtering", text: { en: "A half-resolution pass with `mipmaps: true`; usually the bright part of the image.", ko: "`mipmaps: true`인 절반 해상도 패스. 보통 이미지의 밝은 부분." } },
        { name: "uv", range: "0–1", text: { en: "Canvas uv.", ko: "캔버스 uv." } },
      ],
      returns: { range: "linear, ≥ 0", text: { en: "The glow, to add (times an intensity) on top of the sharp image before tone mapping.", ko: "글로우. 톤 매핑 전에 선명한 이미지 위에 (세기를 곱해) 더한다." } },
      ops: { en: "Four texture reads", ko: "텍스처 읽기 4회" },
      example: {
        kind: "gather",
        glsl: glsl`vec3 sharp = texture(below, c.uv).rgb;
vec3 glow = composite_mipBloom(below, c.uv);
return vec4(finish_reinhard(sharp + 1.5 * glow), 1.0);`,
      },
      mistakes: [
        { en: "Forgetting the mipmaps: every LOD reads level 0 and the bloom is just a brighter copy.", ko: "밉맵을 빼먹는다. 모든 LOD가 0레벨을 읽어 블룸이 그냥 밝은 복사본이 된다." },
        { en: "Blooming the whole image: everything glows and contrast drops. Threshold the field (keep only light above ~1) first.", ko: "이미지 전체를 블룸한다. 모든 것이 빛나고 대비가 떨어진다. 먼저 필드에 임곗값을 건다(약 1을 넘는 빛만 남긴다)." },
      ],
      tier: { en: "T2: a mipmapped field is an extra pass, measured at about twice the generator's cost on a GPU.", ko: "T2: 밉맵 필드는 패스가 하나 더 들고, GPU에서 생성기의 약 두 배 비용으로 측정됐다." },
    },
  },

  "composite.bicubicUp": {
    deps: [],
    glsl: glsl`
vec4 composite_bicubicUp(sampler2D tex, vec2 uv) {
  vec2 size = vec2(textureSize(tex, 0));
  vec2 st = uv * size - 0.5;
  vec2 i = floor(st);
  vec2 f = st - i;
  // Cubic B-spline weights, folded into two linear reads per axis. Level 0 explicitly: the read
  // positions jump between pixel quads, so derivative-based LOD would pick blurry mip levels.
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 h0 = (i - 0.5 + w1 / g0) / size;
  vec2 h1 = (i + 1.5 + w3 / g1) / size;
  vec4 a = textureLod(tex, vec2(h0.x, h0.y), 0.0);
  vec4 b = textureLod(tex, vec2(h1.x, h0.y), 0.0);
  vec4 c = textureLod(tex, vec2(h0.x, h1.y), 0.0);
  vec4 d = textureLod(tex, vec2(h1.x, h1.y), 0.0);
  return g0.y * (g0.x * a + g1.x * b) + g1.y * (g0.x * c + g1.x * d);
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
      credit: "Fast B-spline filtering with linear reads after Sigg & Hadwiger, \"Fast Third-Order Texture Filtering\", GPU Gems 2, ch. 20 (2005).",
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
