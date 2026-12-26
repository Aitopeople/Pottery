# 도메인 워프

좌표를 또 다른 노이즈로 밀어낸 노이즈다. 대리석, 액체, 물속 잉크 같은 모양.

## 그리는 것

아무것도 시뮬레이션하지 않고도 유체처럼 보이는, 소용돌이치고 접힌 필드다. 물에 번지는 잉크, 대리석, 말려 오르는
연기, 느린 액체 배경에 쓴다. [룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는
**흐르는 잉크**이고, **레트로 디더**와 **3D 물결 그라디언트** 밑의 필드다. 카탈로그의 `flow-field`가 이 기법으로
만들어졌다.

## 원리

fbm을 `p`에서 읽지 않고 `p + amount · q(p)`에서 읽는다. `q`는 fbm을 두 번 더 불러 만든 벡터다. 필드가 자기 자신에게
끌려가므로 곧은 노이즈가 말리고 접힌다. 이 한 단계가 `noise_warp1`(fbm 3회)이다. 이미 휜 좌표로 두 번째 벡터 `r`을
만들어 한 번 더 하면 `noise_warp2`(5회)이고, 깊고 겹겹이 접힌 모양이 나온다. 중간 벡터 `q`와 `r`은 공짜로 따라온다.
접힘을 따라 매끄럽게 변하므로, 그 길이나 성분을 색에 넣으면 추가 비용 없이 변화가 생긴다. 필드가 부드럽고 주파수가
낮아서 반해상도로 그려 키워도 아무도 알아채지 못한다. 티어 T2가 하는 일이 그것이다.

## 스케치

`generator` · `T2` · 반해상도 필드와 합성(패스 2개)

```ts
defineEffect({
  name: "domain-warp-sketch",
  kind: "generator",
  tier: "T2",
  description: { en: "Two-level domain warp through a token ramp", ko: "토큰 램프로 칠한 2단 도메인 워프" },
  props: {
    stops: {
      type: "ramp",
      default: [
        { color: "--color-surface-inverse", at: 0 },
        { color: "--color-primary", at: 0.55 },
        { color: "--color-info", at: 1 },
      ],
    },
    scale: { type: "number", default: 2, range: [0.5, 5] },
    amount: { type: "number", default: 2, range: [0, 4] },
    speed: { type: "number", default: 0.04, range: [0, 0.3] },
  },
  uses: ["coord.aspect", "noise.warp2", "color.ramp", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect) * p_scale + vec2(c.time * p_speed, c.seed * 3.7);
  vec2 q, r;
  // 2단, 각각 4옥타브. T2 필드는 반해상도로 그리므로 5옥타브는 낭비다.
  float n = noise_warp2(p, p_amount, 4, q, r);
  // 워프 벡터는 공짜 색 변화다. 노이즈를 더 계산하지 말고 다시 쓴다.
  float t = clamp(n * n * 1.6 + 0.35 * length(q) - 0.1 * r.x, 0.0, 1.0);
  return vec4(color_oklabToLinear(color_ramp(t, p_stops, p_stops_count, false)), 1.0);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `scale` | 0.5–5 | 접힘의 크기. 1.5–3이 액체로 보이고, 4를 넘으면 산만한 대리석이 된다. |
| `amount` | 0–4 | 필드가 끌려가는 거리. 0은 그냥 fbm, 1은 잔잔한 말림, 2–3은 잉크, 4는 혼돈이다. |
| `speed` | 0–0.3 | 흐름. 워프된 필드는 움직임을 키운다. 0.02–0.06이면 이미 살아 있는 느낌이다. |
| 옥타브 | 3–4 | fbm 호출마다(스케치에서는 상수). 반해상도가 다섯째 옥타브를 가린다. |
| `stops` | 2–8 | 결과를 칠하는 램프. 어두운 토큰을 0에 두면 접힘이 깊이로 보인다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **15.8×**. 전체 해상도에서 `noise.warp1`은
29.9×, `noise.warp2`는 47.2×(5옥타브)라 둘 다 T1의 24×를 넘는다. 컴파일러는 T0/T1 효과에서 이를 경고한다. T2로는
필드를 0.5×(픽셀 4분의 1)로 그려 키운다.

줄이는 순서는 옥타브(4 → 3), 워프 단계(`warp2` → `warp1`), 그다음 더 작은 필드다. 3옥타브 1단 워프는 픽셀당 value
noise 9회쯤이다.

## 흔한 실수

- **T1로 선언한다.** 컴파일러가 경고하고 verify가 보고한다. `noise_fbm` 호출로 워프를 직접 써서 숨기지 않는다. 비용은 같고 verify가
  그것을 잰다.
- **색을 위해 노이즈를 더 계산한다.** `q`와 `r`을 다시 쓴다. 색을 위한 fbm을 하나 더 부르면 두 배가 되는 것은 비용뿐이다.
- **필드 안의 그레인이나 가는 선.** 필드를 키우므로 흐려진다. 그레인은 위의 전체 해상도 레이어(pointwise 레이어의
  `finish.grain`)에 둔다.
- **빠른 애니메이션.** 워프는 움직임을 곱한다. 그냥 fbm에서 차분해 보이는 속도도 워프하면 끓어오른다.
- **어두운 접힘의 밴딩.** T2 필드는 RGBA16F이고 출력 디더가 화면을 덮는다. 8비트 중간 버퍼를 넣지 않는다.
- **큰 좌표.** fbm처럼 `scale`과 흐름을 적당히 둬서 노이즈의 정밀도를 지킨다.

## 조합

- Bayer 임계값으로 두 색으로 나누면 **레트로 디더**다([`halftone-dither`](halftone-dither.ko.md)).
- 그라디언트 맵(카탈로그의 `gradient-map`)이나 코사인 팔레트([`palettes`](palettes.ko.md))로 칠한다.
- `coord_perspective`로 기울어진 평면에 얹으면 3D 물결 룩이다. 깊이에 따라 흐리게 한다.
- 워프 벡터 `q`로 다른 레이어의 좌표를 휘면(`warp` 레이어) 액체 글자가 된다.

## 출처

- Inigo Quilez, "Domain Warping": https://iquilezles.org/articles/warp/
- Inigo Quilez, "fBM": https://iquilezles.org/articles/fbm/
- The Book of Shaders, "Fractal Brownian Motion"(도메인 워핑 절): https://thebookofshaders.com/13/
