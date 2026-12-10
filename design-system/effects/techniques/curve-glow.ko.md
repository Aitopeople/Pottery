# 곡선 글로우

곡선까지의 거리로 그리는, 후광 두른 가는 선이다. 네온 선, 빛의 실, 물결 선.

## 그리는 것

꺾이고 교차하는 곳에서 빛나는, 안티에일리어싱된 밝은 가닥이다. 물결치는 선 다발, 제목 아래의 네온 실, 간판
윤곽선에 쓴다. [룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 **선 다발**이고
**네온 사인**의 글로우다. 카탈로그의 `line-waves`와 `neon` 재질이 이 기법으로 만들어졌다.

## 원리

거리를 잴 수 있는 곡선이면 무엇이든 빛나게 할 수 있다. 픽셀마다 곡선까지의 거리 `d`를 구하고, 이를 두 부분으로
나눠 빛으로 바꾼다. 하나는 선 너비만 한 또렷한 심이다. `fwidth`로 안티에일리어싱해 어떤 배율에서도 1픽셀만큼만
부드럽다. 다른 하나는 `1/d`처럼 줄어드는 후광이다. 그래서 곡선이 만나는 곳에 빛이 쌓인다. 후광은 물감이 아니라
빛이다. 선형 RGB에서 더하고, 모든 곡선을 먼저 합한 뒤 톤 매핑을 한 번만 해서 밝은 교차점이 잘리지 않고 부드럽게
눌리게 한다. `pattern_sineDist`는 사인파까지의 거리를 준다(기울기 보정 포함). [`sdf-ops`](sdf-ops.ko.md)의
SDF도 똑같이 쓸 수 있다. 라이트 테마에서는 더한 빛이 사라지므로 심을 잉크로 그린다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "curve-glow-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Glowing sine lines, ink on light themes", ko: "빛나는 사인 곡선, 라이트 테마에서는 잉크" },
  props: {
    color: { type: "color", default: "--color-primary" },
    count: { type: "int", default: 5, range: [1, 8] },
    amplitude: { type: "number", default: 0.1, range: [0, 0.3] },
    glow: { type: "number", default: 0.3, range: [0, 2] },
    speed: { type: "number", default: 0.6, range: [0, 3] },
  },
  uses: ["coord.aspect", "pattern.curveGlow", "finish.tonemap", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
  themes: { light: "ink" },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float light = 0.0;
  float core = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= p_count) break;
    float k = float(i);
    float d = pattern_sineDist(p - vec2(0.0, 0.05 * k - 0.1), p_amplitude, 4.0 + 0.7 * k, c.time * p_speed + 1.3 * k);
    // 매핑하기 전에 모든 선의 빛을 합한다. 선이 교차하는 곳에 후광이 쌓인다.
    light += pattern_curveGlow(d, 0.004, p_glow);
    core = max(core, pattern_curveGlow(d, 0.004, 0.0));
  }
  vec3 rgb = color_oklabToLinear(p_color.xyz);
  // 다크 테마: 빛이고 톤 매핑은 한 번. 라이트 테마: 더한 빛은 흰 바탕에서 사라지므로 심을 잉크로 그린다.
  vec3 glow = finish_reinhard(rgb * light);
  float a = c.dark > 0.5 ? clamp(max(glow.r, max(glow.g, glow.b)), 0.0, 1.0) : core;
  return c.dark > 0.5 ? vec4(glow, a) : vec4(rgb * core, core);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `count` | 1–8 | 선 개수. 루프는 8로 묶여 있고 prop으로 끊으므로 바꿔도 다시 컴파일하지 않는다. |
| 너비 | 0.002–0.02 | `coord_aspect` 단위의 심 두께(0.004 ≈ 높이 700px 캔버스에서 2–3px). |
| `glow` | 0–2 | 후광 세기. 0은 그냥 선, 0.2–0.5는 네온, 1을 넘으면 선이 안개가 된다. |
| `amplitude` | 0–0.3 | 물결 높이. |
| `speed` | 0–3 | 위상 속도. 선마다 오프셋을 줘서 한 몸처럼 움직이지 않게 한다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **9.4×**. 곡선 하나와 그 글로우가 1.6×이고,
비용은 개수에 비례한다(여기서는 선마다 `pattern_curveGlow`를 두 번, 후광과 심에 부른다).

- 픽셀당 곡선은 8개 이하로 둔다. 공개된 효과에서 보이는 24–72개짜리 선 다발은 T2 필드로 보내거나, 더 적고 굵은
  획으로 그린다.
- 라이트 테마 전용이면 후광 호출을 빼고, 다크 전용이면 심 호출을 뺀다.

## 흔한 실수

- **선마다 더하기 전에 클램프한다.** 그러면 교차점에 후광이 쌓이지 못한다. 먼저 합하고 톤 매핑은 한 번 한다.
- **라이트 테마에서 더하는 글로우.** 흰색에 빛을 더해도 흰색이라 선이 사라진다. `c.dark`로 분기하고(유니폼이라
  `fwidth`가 유효하다) `themes: { light: "ink" }`를 선언한다. 컴파일러가 둘을 함께 요구한다.
- **고정된 픽셀 너비.** `smoothstep(0.0, 0.003, d)`는 큰 캔버스에서 흐리고 작은 캔버스에서 계단이 진다. 조각은
  `fwidth`로 픽셀을 잰다.
- **비균일 분기 뒤의 `fwidth`.** 모든 픽셀에서 글로우를 계산한 뒤에 고른다.
- **가파른 곡선까지의 세로 거리.** 비탈에서 선이 가늘어진다. `pattern_sineDist`가 기울기를 보정한다.
- **sRGB 값을 톤 매핑한다.** 선형 빛을 매핑한다. sRGB 인코딩은 출력 단계가 한다.
- **끝나지 않는 후광.** `1/d`는 캔버스 전체에 닿아 검정 레벨을 띄운다. 감쇠를 두거나 `glow`를 작게 하면 배경이
  어둡게 남는다.

## 조합

- 위에 T2 블룸 레이어(`composite.mipBloom`)를 얹으면 뜨거운 네온이 된다. T2의 **선 다발**이다.
- [`sdf-ops`](sdf-ops.ko.md)의 SDF(둥근 사각형, 글자)를 `d`로 쓰면 네온 윤곽선이 된다.
- 선을 [`ribbons`](ribbons.ko.md)의 밑단을 따라 그리면 가장자리가 밝은 오로라가 된다.
- 선마다 `noise_hash11(int(c.time * 12.0))`로 네온을 깜빡이면 고장 난 관이 된다.

## 출처

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "distance estimation"(기울기로 나누기): https://iquilezles.org/articles/distance/
- Erik Reinhard et al., "Photographic Tone Reproduction for Digital Images", SIGGRAPH 2002(톤 곡선):
  https://dl.acm.org/doi/10.1145/566654.566575
