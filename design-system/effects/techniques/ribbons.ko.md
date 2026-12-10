# 리본과 커튼

밑단이 흔들리는 사인 띠. 오로라 커튼, 흐르는 빛 리본, 부드러운 물결.

## 그리는 것

드리워져 흔들리는 색 띠다. 제목 뒤의 오로라 커튼, 섹션을 가로지르는 빛 리본, 히어로 아래쪽에 겹친 물결에 쓴다.
[룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 **오로라 커튼**이고, 여기서
`cursor-light`가 밑단을 포인터 쪽으로 끌어올린다. 카탈로그의 `aurora`가 이 기법으로 만들어졌다.
[`curve-glow`](curve-glow.ko.md)는 같은 곡선을 따라 가는 선을 그린다.

## 원리

리본은 곡선 `y = y0 + amp · sin(freq · x + phase)` 둘레의 부드러운 띠다. 세로 거리만 재면 곡선이 가파른 곳에서
띠가 가늘어지므로, `pattern_ribbon`은 기울기로 나눈다(곡선까지의 1차 근사 거리). 커튼은 한쪽으로만 퍼진다. 밑단
바로 위가 밝고 위로 갈수록 옅어져, 선에 매달린 빛처럼 보인다. 기계적이지 않고 자연스럽게 보이게 하는 것은 두
가지다. 사인 전에 `x`를 느리고 주파수 낮은 노이즈로 흔들고(불규칙한 밑단), 주파수와 속도가 다른 커튼 몇 장을 겹쳐
서로 어긋나며 흐르게 한다. 색은 `x`를 따라 토큰 사이에서 OKLab으로 섞여 바뀌므로, 하늘을 가로지르며 색조가 옮겨 간다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "ribbons-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Layered aurora curtains with a noisy hem", ko: "밑단이 흔들리는 겹 오로라 커튼" },
  props: {
    colors: { type: "colors", default: ["--color-graphic-1", "--color-info"], min: 2, max: 2 },
    height: { type: "number", default: 0.45, range: [0.1, 1] },
    intensity: { type: "number", default: 1.2, range: [0.2, 3] },
    speed: { type: "number", default: 0.5, range: [0, 2] },
  },
  uses: ["coord.aspect", "noise.simplex2", "pattern.ribbon", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // x에 느리고 주파수 낮은 노이즈: 완벽한 사인 대신 불규칙한 밑단이 된다.
  float wobble = 0.12 * noise_simplex2(vec2(p.x * 1.3, c.time * 0.15 + c.seed));
  float t = c.time * p_speed;
  float light = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    vec2 q = vec2(p.x + wobble * (1.0 + k), p.y);
    light += pattern_curtain(q, -0.2 + 0.08 * k, 0.06, 3.0 + k, t * (1.0 + 0.3 * k) + 2.1 * k, p_height) / (1.0 + k);
  }
  // x를 따라 색조를 바꾼다. 두 토큰 사이를 OKLab에서 섞는다.
  vec3 rgb = color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, smoothstep(-0.6, 0.6, p.x + wobble)));
  // 프리멀티플라이드 색에 덮임을 알파로: 밝은 페이지에서도 보인다.
  float a = clamp(light * p_intensity, 0.0, 1.0);
  return vec4(rgb * a, a);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `height` | 0.1–1 | 커튼이 밑단 위로 올라가는 높이(짧은 변 단위). 0.3–0.6이 오로라, 1이면 높은 베일이다. |
| `intensity` | 0.2–3 | 덮임 이득. 2를 넘으면 겹친 커튼이 잘려 단색이 된다. |
| `speed` | 0–2 | 물결의 위상 속도. 0.3–0.8은 흐르고, 1.5를 넘으면 잔물결이 인다. |
| amp, freq | 0.02–0.12, 2–8 | 물결 높이와 개수(스케치에서는 상수). 낮은 freq에 작은 amp는 빛처럼, 높은 freq는 물처럼 보인다. |
| 커튼 수 | 2–4 | 루프 횟수. 커튼마다 픽셀당 sin 1회, cos 1회다. 4를 넘으면 대개 비용만 는다. |
| wobble | 0.05–0.2 | x에 주는 노이즈. 0이면 기계적인 사인, 0.25를 넘으면 밑단이 찢어진다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **7.7×**. 커튼이나 리본 하나가 1.4×이고,
simplex 흔들림은 2.9×이며 모든 커튼이 나눠 쓴다. 그러니 루프 밖에서 한 번만 계산한다. T1 안에 넉넉히 든다.

- 커튼 수는 2–4로 둔다. 바뀌어야 한다면 8로 묶인 루프와 `count` prop을 쓴다.
- 흔들림에 fbm을 쓰지 않는다. 밑단에는 simplex 한 옥타브면 충분하고, fbm은 네 배 비싸다.

## 흔한 실수

- **세로 거리를 손으로 잰다.** `abs(p.y - curve)`는 비탈에서 띠를 가늘게 만든다. 조각이 기울기로 나눠 두었으니
  되돌리지 않는다.
- **라이트 테마에서 빛을 더한다.** 흰 페이지에 빛을 더해도 아무것도 바뀌지 않아 오로라가 사라진다. 스케치처럼
  프리멀티플라이드 색에 덮임을 알파로 돌려주거나 `themes: { light: "ink" }`를 쓴다. `blend="add"`/`"screen"`은
  어두운 섹션에만 쓴다.
- **밑단이 옆으로 미끄러진다.** `p.x`에 시간을 더하면 커튼 전체가 옆으로 흘러간다. 대신 `phase`와 노이즈의 둘째
  축을 움직인다.
- **옅어지는 부분의 밴딩.** 어두운 하늘 위로 길고 희미하게 옅어지면 계단이 진다. 레이어가 접힌 셰이더 안에 있는
  한 출력 디더가 덮는다. 덮임을 반올림하지 않는다.
- **빛을 다 더하기 전에 자른다.** 커튼을 먼저 다 더하고 한 번만 자른다.
- **프레임레이트에 따라 달라지는 포인터 추종.** 밑단이 포인터를 따라간다면 런타임의 부드럽게 한 포인터(또는
  `cpu`에서 `1 - exp(-dt/τ)`)를 쓴다. 프레임마다 고정 비율로 다가가지 않는다.

## 조합

- 밑단을 포인터 쪽으로 끈다. `y0`에 `0.1 * exp(-8.0 * abs(p.x - pointerX))`를 더한다(포인터는 `cpu`에서
  `coord_aspect` 단위로 넘긴다).
- 위에 [`curve-glow`](curve-glow.ko.md)로 가늘고 밝은 리본을 얹는다. 어두운 테마에서는 더하기로 섞는다.
- x를 따라 OKLCh 섞기나 램프([`palettes`](palettes.ko.md))로 칠한다.
- 스택 맨 위에서 `grain`과 `vignette`로 한 번 마무리한다.

## 출처

- The Book of Shaders, "Shaping functions": https://thebookofshaders.com/05/
- Inigo Quilez, "distance estimation"(폭이 일정한 띠를 위해 그라디언트로 나누기):
  https://iquilezles.org/articles/distance/
- The Book of Shaders, "Noise"(value noise와 simplex noise): https://thebookofshaders.com/11/
