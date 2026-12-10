# 프랙털 브라운 운동(fbm)

같은 노이즈를 주파수는 두 배씩, 진폭은 줄여 가며 겹친다. 구름, 연기, 안개, 지형, 종이.

## 그리는 것

크기마다 디테일이 있는 부드러운 자기 유사 질감이다. 구름 낀 배경, 흘러가는 안개, 얼룩진 표면, 도형의 불규칙한
가장자리에 쓴다. [룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 **레트로 디더**와
**3D 물결 그라디언트** 밑의 필드이고, 모든 도메인 워프 룩(**흐르는 잉크**)의 재료다. 카탈로그의 `grain-gradient`,
`flow-field`, `paper-texture`가 이 기법을 쓴다.

## 원리

부드러운 노이즈 한 옥타브는 뭉툭하고 심심하다. 주파수를 두 배, 진폭을 절반으로 한 옥타브를 더하고, 또 하나를
더한다. 옥타브마다 큰 모양은 그대로 두고 더 작은 디테일만 보탠다. 옥타브마다 남기는 진폭(`gain`)이 성격을 정한다.
0.5가 전형적인 구름이고, 높으면 거칠어지고, 낮으면 매끄러워진다. 옥타브 사이에 좌표를 조금씩 돌리면
(`noise_fbm`이 그렇게 한다) 옥타브마다의 격자가 겹쳐 보이는 격자선이 사라진다. 합은 0–1로 정규화되지만 0.5 근처에
몰리므로, 색을 고르기 전에 `smoothstep`으로 늘린다. 변형으로 `abs(2n − 1)`은 몽글몽글한 "turbulence",
`1 − abs(2n − 1)`은 날카로운 능선이 된다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "fbm-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Drifting fbm clouds between two tokens", ko: "두 토큰 사이를 흐르는 fbm 구름" },
  props: {
    colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary"], min: 2, max: 2 },
    scale: { type: "number", default: 3, range: [1, 8] },
    octaves: { type: "int", default: 5, range: [1, 5] },
    gain: { type: "number", default: 0.5, range: [0.3, 0.7] },
    contrast: { type: "number", default: 0.2, range: [0.05, 0.4] },
    speed: { type: "number", default: 0.08, range: [0, 0.5] },
  },
  uses: ["coord.aspect", "noise.fbm", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect) * p_scale;
  // 한 축으로만 흘린다. 다른 축은 시드로 옮겨 두 캔버스가 서로 다르게 보이게 한다.
  p += vec2(c.time * p_speed, c.seed * 7.31);
  float n = noise_fbm(p, p_octaves, p_gain);
  // fbm은 0.5 근처에 몰린다. 색을 고르기 전에 늘린다.
  float t = smoothstep(0.5 - p_contrast, 0.5 + p_contrast, n);
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, t)), 1.0);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `scale` | 1–8 | 캔버스 높이당 무늬 수. 2–4가 구름이고 8이면 잔 얼룩이다. |
| `octaves` | 1–5 | 디테일 단계. 3이면 부드럽고 5면 또렷하다. 조각은 5에서 멈춘다. 그보다 작은 디테일은 픽셀보다 작다. |
| `gain` | 0.3–0.7 | 옥타브마다 남기는 진폭. 0.5가 전형, 0.65는 거칠고 자글자글하고, 0.35는 매끄럽고 뭉툭하다. |
| `contrast` | 0.05–0.4 | 0.5 주변을 늘리는 반폭. 작으면 경계가 또렷한 섬, 0.3 이상이면 부드러운 안개다. |
| `speed` | 0–0.5 | 초당 노이즈 단위로 흐르는 양. 0.05–0.15는 날씨, 0.3을 넘으면 바람처럼 보인다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **11.7×**. `noise.fbm` 5옥타브가 10.6×이고,
옥타브 하나가 value noise 1회(2.3×)이므로 비용은 `octaves`에 거의 비례한다. T1이다.

- 먼저 옥타브를 줄인다. 3옥타브는 5옥타브의 60%쯤이고, 부드러운 배경에서는 차이가 보이지 않는다. 거친 포인터
  기기의 예산은 3이다.
- 픽셀당 fbm을 세 번 넘게 부르면 그것은 도메인 워프다. [`domain-warp`](domain-warp.ko.md)와 T2를 쓴다.
- 움직이지 않는 질감(종이)은 T0으로 선언한다. 한 번만 그린다.

## 흔한 실수

- **대비가 꽉 찰 거라 기대한다.** fbm은 0.2–0.8을 거의 벗어나지 않아, 그대로 램프에 넣으면 물 빠진 색이 된다. 늘린다.
- **두 축에 시간을 더해 움직인다.** 필드 전체가 그림을 끄는 것처럼 대각선으로 미끄러진다. 한 축만 움직이거나,
  `noise_perlin3`의 셋째 축에 시간을 넣어 제자리에서 변하게 한다.
- **직접 만든 노이즈에 `fract(sin(…))` 해시.** GPU마다 결과가 다르고 모바일에서 무늬가 깨진다. 컴파일러가 거부한다.
  `noise.hash`(정수 PCG) 위에 만든다.
- **큰 좌표.** `p * 50.0 + c.time`은 수천 단위까지 커진다. 칸 안 위치의 정밀도가 떨어져 노이즈가 각진다. 배율은
  적당히, 흐름은 느리게 둔다. 시간은 1000초에서 감기므로 17분쯤에 한 번 튄다. 거슬리면 긴 흐름을 주기 함수로 만든다.
- **어두운 안개의 밴딩.** 대비 낮은 어두운 필드는 계단이 진다. 출력 디더가 덮는다. 그레인은 따로 고르는 보이는
  질감(`finish.grain`)이지 밴딩 해결책이 아니다.
- **작은 캔버스에 옥타브가 너무 많다.** 픽셀보다 작은 옥타브는 필드가 움직일 때 자글거리기만 한다.

## 조합

- `p + amount * (vec2(fbm(p), fbm(p + 5.2)) - 0.5)`를 다시 fbm에 넣으면 [`domain-warp`](domain-warp.ko.md)다.
- 두 색 대신 토큰 램프([`palettes`](palettes.ko.md))로 칠한다.
- 마스크 가장자리([`reveal-masks`](reveal-masks.ko.md))나 리본 밑단([`ribbons`](ribbons.ko.md))을 흔든다.
- Bayer로 양자화하면 레트로 룩이다([`halftone-dither`](halftone-dither.ko.md)).

## 출처

- Inigo Quilez, "fBM": https://iquilezles.org/articles/fbm/
- The Book of Shaders, "Fractal Brownian Motion": https://thebookofshaders.com/13/
- Jarzynski & Olano, "Hash Functions for GPU Rendering", JCGT 2020: https://www.jcgt.org/published/0009/03/02/
