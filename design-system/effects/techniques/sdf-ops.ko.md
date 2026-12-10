# 부호 거리 연산

도형을 거리 필드로 두고 min, 부드러운 min, 반복, 외곽선, 양파로 엮는다. 블롭, 격자, 배지, 마스크.

## 그리는 것

수식 몇 줄로 어떤 크기에서든 또렷하거나 끈적한 도형을 그린다. 서로 녹아드는 도형, 점이나 타일의 반복 격자, 어떤
도형이든 둘러싸는 외곽선과 동심원, 요소의 `border-radius`에 맞춘 둥근 패널에 쓴다.
[룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 SDF가 **스크롤 리빌 히어로**와
**네온 사인**의 마스크를 만들고, 카탈로그의 `circle`, `ring`, `rounded-box`, `capsule`의 모양을 만든다.

## 원리

부호 거리 필드는 점마다 도형 가장자리에서 얼마나 떨어져 있는지를 돌려준다. 안쪽은 음수, 바깥은 양수다. 거리이므로
나머지는 모두 평범한 산술로 나온다. 두 도형의 합집합은 `min(a, b)`, 교집합은 `max(a, b)`, 차집합은 `max(a, −b)`다.
부드러운 최소는 폭 `k`에 걸쳐 둘을 섞어 도형이 서로 녹아들게 한다. `p − s · round(p / s)`로 공간을 접으면 도형
하나가 격자 전체를 그린다. `abs(d) − w`는 어떤 도형이든 폭 `2w`의 외곽선으로 바꾸고("양파"), 한 번 더 하면
동심원이 된다. 거리를 1픽셀 `fwidth` 가장자리로 덮임으로 바꾸면(`sdf_fill`, `sdf_stroke`) 어떤 배율에서도 모든
가장자리가 안티에일리어싱된다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "sdf-ops-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Smooth union, onion ring and a repeated dot grid", ko: "부드러운 합집합, 양파 고리, 반복 점 격자" },
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-line-strong"], min: 2, max: 2 },
    melt: { type: "number", default: 0.04, range: [0, 0.2] },
    spacing: { type: "number", default: 0.08, range: [0.03, 0.3] },
  },
  uses: ["coord.aspect", "sdf.circle", "sdf.roundedBox", "sdf.smin", "sdf.aastep", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // 반복: 공간을 한 칸으로 접으면 원 하나가 격자 전체를 그린다.
  vec2 cell = p - p_spacing * round(p / p_spacing);
  float dots = sdf_circle(cell, p_spacing * 0.12);
  // 움직이는 원과 둥근 상자의 부드러운 합집합: 섞는 폭에 걸쳐 서로 녹아든다.
  float a = sdf_circle(p - vec2(0.2 * sin(c.time * 0.7), 0.0), 0.16);
  float b = sdf_roundedBox(p + vec2(0.12, 0.05), vec2(0.14, 0.09), 0.04);
  float blob = sdf_smin(a, b, p_melt);
  // 양파: |d| - w는 어떤 도형이든 둘러싸는 외곽선이다. 여기서는 블롭 바깥 0.05에 있는 고리.
  float ring = abs(blob - 0.05) - 0.006;
  // 합집합은 min이다. 그다음 1픽셀 가장자리로 덮임을 낸다.
  float fill = sdf_fill(min(blob, ring));
  float grid = sdf_fill(dots) * (1.0 - fill);
  vec3 rgb = color_oklabToLinear(mix(p_colors[1].xyz, p_colors[0].xyz, fill));
  float alpha = fill + 0.5 * grid;
  return vec4(rgb * alpha, alpha);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `melt` | 0 – 작은 도형의 절반 | 부드러운 min의 폭(거리와 같은 단위). 0이면 딱딱한 합집합, 크면 작은 도형을 삼킨다. |
| `spacing` | 0.03–0.3 | 격자 주기. 반복하는 도형은 한 칸 안에 들어가야 한다(반지름 < spacing/2). 아니면 이웃 칸이 자른다. |
| 양파 폭 | 1px 이상 | 외곽선 두께의 절반. 1픽셀보다 얇으면 외곽선이 끊긴다. `sdf_stroke`가 최솟값을 처리한다. |
| 반지름, 반크기 | p 단위 | 기본 도형의 크기. `sdf_roundedBox`는 반크기와 CSS 순서의 모서리 반지름을 받는다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **3.9×**. 여기 나온 기본 도형과 연산은 모두
1× 안팎(length 하나, min/max 몇 개)이라, 도형이 열두 개쯤이어도 T1에 쉽게 든다.

- 비용은 픽셀당 계산하는 기본 도형의 수다. 반복은 공짜다. 도형 하나로 사본을 몇 개든 그린다.
- 큰 캔버스의 일부만 덮는 도형은 싼 경계 검사(`if (length(p) > R)`)로 일을 건너뛸 수 있다. 다만 `fwidth`를 쓰는
  가장자리는 그런 분기 전에 계산한다.

## 흔한 실수

- **도형을 늘리려고 `p`의 배율을 바꾼다.** 결과가 더는 거리가 아니어서 가장자리가 고르지 않게 흐려진다. 도형의
  크기를 바꾸거나, 균일하게 배율을 바꾼 뒤 거리를 배율로 나눈다.
- **가장자리에 `step`.** 계단이 진다. 이펙트 캔버스에는 MSAA가 없다. `sdf_fill`/`sdf_stroke`/`sdf_aastep`을 쓴다.
- **단위를 섞는다.** uv 단위의 `k`에 px 단위 거리를 쓰면 아무것도 녹지 않거나 전부 녹는다. 도형 레이어는 CSS px를
  돌려주므로, 거기서는 `c.px`로 `p`를 만든다.
- **부드러운 min이 순서와 무관하다고 기대한다.** 2차 smin은 결합 법칙이 성립하지 않는다. 세 도형을 다른 순서로
  섞으면 조금씩 다르다. 순서를 고정해 섞는다.
- **칸보다 큰 도형을 반복한다.** 칸 경계에서 잘린다. 3×3 이웃을 확인하거나(`pattern_hashCells`처럼) 도형을 줄인다.
- **차집합을 정확한 거리로 여긴다.** `max(a, −b)`는 안팎 판정은 맞지만 바깥 거리를 작게 잡는다. 채우기에는 괜찮고,
  폭이 일정한 글로에는 틀리다.
- **라이트 테마.** 밝은 페이지에서 밝은 토큰으로 채운 도형은 사라진다. 두 테마 모두에서 대비가 있는
  토큰(`--color-primary`, `--color-line-strong`)을 고르거나 `c.dark`로 분기하고 `themes: { light: "own" }`을 선언한다.

## 조합

- 도형을 마스크로 쓰거나(`id`를 주고 다른 레이어에서 `mask`) [`curve-glow`](curve-glow.ko.md) 네온의 `d`로 쓴다.
- 진행도에 따라 도형을 키우면 [`reveal-masks`](reveal-masks.ko.md)다.
- 거리에 노이즈를 더하면(`d += k * (noise − 0.5)`) 손으로 그린 듯하거나 녹아 흩어지는 가장자리가 된다.
- `sdf_smin2`는 b를 얼마나 섞을지를 돌려준다. 그 값으로 두 도형의 색을 OKLab에서 섞는다.

## 출처

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
- Inigo Quilez, "distance functions"(연산: 반복, 양파, 둥글리기): https://iquilezles.org/articles/distfunctions/
- The Book of Shaders, "Shapes": https://thebookofshaders.com/07/
