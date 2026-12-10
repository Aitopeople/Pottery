# 팔레트

수를 색으로 바꾼다. OKLab의 토큰 램프, OKLCh의 색상 쓸기, 코사인 팔레트.

## 그리는 것

혼자서는 아무것도 그리지 않는다. 거의 모든 룩의 색 매핑 단계다. 필드(fbm, 워프, 메타볼 합, 거리)가 0에서 1 사이의 수를
내면, 팔레트가 그 수의 색을 정한다. [룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는
**흐르는 잉크**와 **메타볼**의 `gradient-map`이고, **레트로 디더**의 두 토큰 색이며, **오로라 커튼**의 색상 쓸기다.
카탈로그의 `duotone`/`gradient-map`이 이 기법으로 만들어졌다.

## 원리

방법은 셋이고, 색이 어디서 오느냐가 다르다. **토큰 램프**는 위치가 붙은 토큰 색을 8개까지 받아 이웃끼리 보간한다.
Pottery는 토큰을 OKLab으로 넘기고, 거기서 보간하면 중간색도 양 끝만큼 밝고 채도가 높다(RGB 중간색은 회색이 된다).
**색상 쓸기**는 밝기, 채도, 색상을 따로 보간한다(OKLCh). 그래서 파랑에서 노랑으로 가는 램프가 회색이 아니라 초록을 지난다.
색상은 색상환을 짧은 쪽으로 돌아야 한다. **코사인 팔레트**는 숫자 열두 개로 부드러운 팔레트 하나를 통째로 만든다.
`a + b · cos(2π(c · t + d))`이고, 채널마다 밝기, 대비, 주파수, 위상이다. 싸고 무지갯빛에 좋지만 토큰 색이 없다. `a`를
토큰에서 끌어내고 강조에만 쓴다.

## 스케치

`generator` · `T1` · 패스 1개(띠 세 개: 램프, OKLCh 쓸기, 코사인 팔레트)

```ts
defineEffect({
  name: "palettes-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "A token ramp, an OKLCh sweep and a cosine palette", ko: "토큰 램프, OKLCh 색상 쓸기, 코사인 팔레트" },
  props: {
    stops: {
      type: "ramp",
      default: [
        { color: "--color-surface-inverse", at: 0 },
        { color: "--color-primary", at: 0.5 },
        { color: "--color-info", at: 1 },
      ],
    },
    stepped: { type: "boolean", default: false },
    ends: { type: "colors", default: ["--color-primary", "--color-warning"], min: 2, max: 2 },
    base: { type: "color", default: "--color-primary" },
    contrast: { type: "number", default: 0.35, range: [0, 0.5] },
    spread: { type: "number", default: 0.33, range: [0, 0.5] },
  },
  uses: ["color.ramp", "color.cosinePalette", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  float t = c.uv.x;
  vec3 rgb;
  if (c.uv.y > 0.66) {
    // 토큰 램프: 스톱은 OKLab(L, a, b, at)으로 들어온다. 거기서 섞어야 중간색이 선명하다.
    rgb = color_oklabToLinear(color_ramp(t, p_stops, p_stops_count, p_stepped));
  } else if (c.uv.y > 0.33) {
    // 두 토큰 사이의 OKLCh 쓸기. 색상환을 짧은 쪽으로 돈다.
    vec3 a = color_oklabToOklch(p_ends[0].xyz);
    vec3 b = color_oklabToOklch(p_ends[1].xyz);
    float dh = b.z - a.z;
    dh -= 6.2831853 * floor(dh / 6.2831853 + 0.5);
    vec3 lch = vec3(mix(a.xy, b.xy, t), a.z + dh * t);
    rgb = color_oklabToLinear(color_oklchToOklab(lch));
  } else {
    // 토큰을 중심으로 한 코사인 팔레트: a = 토큰의 표시 색, b = 대비, d = 채널별 위상.
    vec3 a = color_oklabToSrgb(p_base.xyz);
    vec3 srgb = color_cosinePalette(t + c.time * 0.05, a, vec3(p_contrast), vec3(1.0), vec3(0.0, p_spread, 2.0 * p_spread));
    // 코사인 팔레트는 표시 값이다. 레이어를 나가기 전에 선형으로 디코딩한다.
    rgb = color_srgbToLinear(clamp(srgb, 0.0, 1.0));
  }
  return vec4(rgb, 1.0);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `stops` | 2–8개, 위치 오름차순 | 램프. 필드가 깊이로 읽히면 가장 어두운 토큰을 0에 둔다. |
| `stepped` | 불리언 | 스톱마다 색을 붙잡아 둔다. 포스터처럼 끊긴 띠가 된다(띠 경계가 깨지므로 입력을 부드럽게 한다). |
| `ends` | 토큰 2개 | OKLCh 쓸기의 양 끝. 둘 다 채도가 있어야 한다. 회색에는 쓸기를 시작할 색상이 없다. |
| `contrast`(b) | 0–0.5 | 코사인 팔레트의 진폭. 0.5를 넘으면 채널이 0이나 1에서 잘린다. |
| `spread`(d) | 0–0.5 | 채널 사이의 위상 차. 0은 한 색상의 맥동, 0.33은 온전한 무지개다. |
| 주파수(c) | 0.5–2 | t 위의 반복 횟수(스케치에서는 1). 2를 넘으면 팔레트가 되풀이되는 게 보인다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **9.9×**. `color.ramp`는 5.5×(구간 검사 최대 7회),
`color.oklab`은 1.9×, 코사인 팔레트는 1.1×다. 모두 T1이다.

- 스톱이 2–3개인 램프는 8개보다 싸다. 루프는 8에서 끝나고 스톱 개수에서 끊긴다.
- 픽셀마다 변환하는 것은 싸지만, 같은 토큰을 픽셀마다 변환하는 것은 낭비다. 색이 상수면 상수로 둔다(컴파일러가 루프
  밖으로 대신 빼 주지 않는다).

## 흔한 실수

- **sRGB나 선형 RGB에서 섞는다.** 중간색이 회색이 되거나(보색 토큰) 너무 어두워진다. OKLab에서 섞는다.
- **색상을 먼 쪽으로 돈다.** OKLCh 색상을 350°에서 10°로 그대로 보간하면 모든 색상을 훑고 지나간다. 스케치처럼 차이를
  (−π, π]로 감는다. 런타임의 ramp 프롭은 색상을 펼친 OKLCh가 아니라 OKLab을 보낸다. 그래서 `color_rampLch`에는 직접 펼친
  스톱이 필요하다.
- **OKLCh의 회색 스톱.** 채도 0의 색상은 아무 값이나 될 수 있어서, 회색에서 출발한 쓸기는 엉뚱해 보이는 색을 고른다.
  중립색 스톱이 있으면 OKLab에서 섞는다.
- **코사인 팔레트를 빛으로 쓴다.** 그 값은 표시 값(sRGB 인코딩)이다. 선형 빛으로 쓰면 너무 어둡고 채도가 지나치다.
  `color_srgbToLinear`로 디코딩한다.
- **색 리터럴.** 이펙트 안의 `vec3(0.5)`, `vec3(0.0, 0.33, 0.67)`은 테마를 무시하는 하드코딩 색이다. 컴파일러가
  경고한다. 팔레트는 토큰과 프롭에서 끌어낸다.
- **sRGB를 반환한다.** 레이어끼리는 선형 RGB를 주고받고, 출력 단계가 sRGB로 한 번 인코딩한다. 두 번 인코딩하면 물 빠진
  색이 된다.
- **계단 램프나 긴 어두운 램프의 밴딩.** 계단 띠는 경계가 깨진다. 입력을 흐리거나 `sdf_aastep`으로 두 조회 값을 섞는다.
  긴 어두운 램프는 8비트에서 계단이 진다. 출력 디더가 덮는다.

## 조합

- [`fbm`](fbm.ko.md), [`domain-warp`](domain-warp.ko.md), [`metaballs`](metaballs.ko.md)의 필드를 램프로 칠한다.
- [`hash-cells`](hash-cells.ko.md)의 id나 [`tri-warp`](tri-warp.ko.md)의 접힘을 코사인 팔레트로 물들이면 무지갯빛이
  난다.
- 스톱 두 개와 Bayer 문턱값이면 레트로 2색이 된다([`halftone-dither`](halftone-dither.ko.md)).
- `color_hueRotate`는 토큰의 밝기를 지키며 색상을 시간에 따라 돌린다. 느린 색 순환에 쓴다.

## 출처

- Björn Ottosson, "A perceptual color space for image processing"(OKLab, OKLCh):
  https://bottosson.github.io/posts/oklab/
- Inigo Quilez, "palettes": https://iquilezles.org/articles/palettes/
- CSS Color Module Level 4, 보간과 색상: https://www.w3.org/TR/css-color-4/#interpolation
