# 극좌표 빛줄기

한 점에서 부채꼴로 퍼지는 빛줄기. 신의 빛줄기, 안개를 뚫는 스포트라이트, 햇살 무늬.

## 그리는 것

콘텐츠 위나 옆의 광원에서 퍼지는 고르지 않은 빛줄기와 광원의 빛무리다.
[룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 **신의 빛줄기 히어로**이고, 메시
그라디언트 위에서 원점이 포인터를 따라간다. 카탈로그의 `light-rays`가 이 기법으로 만들어졌다.

## 원리

광원을 중심으로 한 극좌표에서 작업한다. 빛줄기 무늬는 각도에만 달려 있고, 밝기는 반지름에 따라 떨어진다.
`pattern_polarRays`는 빛줄기 수가 `n`과 `n + 3`인 각도의 코사인 두 개를 더한다. 둘이 서로 맥놀이를 일으켜 빛줄기가
고르지 않게 나오고, 거듭제곱으로 날카롭게 다듬는다. 빛줄기 수는 정수로 내림하므로 무늬가 ±π에서 이음매 없이 만난다. 지수
함수 꼴의 반지름 감쇠를 곱하고, 광원에 작은 빛무리를 더하고, 빛줄기 방향을 따라 읽는 느린 노이즈로 빛줄기를 깜박이게
한다. 각도를 그대로 노이즈에 넣지 않는다. π에서 −π로 튄다. 대신 방향 벡터 `(cos a, sin a)`를 넣는다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "polar-rays-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Uneven light rays from a point, with a glow", ko: "한 점에서 퍼지는 고르지 않은 빛줄기와 광원 빛무리" },
  props: {
    color: { type: "color", default: "--color-primary" },
    origin: { type: "vec2", default: [0, 0.65], bindable: ["pointer"] },
    count: { type: "number", default: 14, range: [2, 40] },
    sharpness: { type: "number", default: 4, range: [1, 16] },
    falloff: { type: "number", default: 2.5, range: [0.5, 8] },
    intensity: { type: "number", default: 1.2, range: [0, 3] },
  },
  uses: ["coord.aspect", "pattern.polarRays", "noise.value2", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec2 d = p - p_origin;
  float r = length(d);
  float rays = pattern_polarRays(p, p_origin, p_count, p_sharpness, c.time * 0.2);
  // 빛줄기마다 깜박임: 방향 벡터로 노이즈를 읽는다. 방향에는 이음매가 없다(각도에는 있다).
  vec2 dir = d / max(r, 1e-4);
  rays *= 0.6 + 0.4 * noise_value2(dir * 4.0 + vec2(c.time * 0.3, c.seed));
  float light = rays * exp(-p_falloff * r) + 0.4 * exp(-14.0 * r);
  // 프리멀티플라이드이고 빛을 커버리지로 쓴다. 밝은 페이지에서도 보인다.
  float a = clamp(light * p_intensity, 0.0, 1.0);
  return vec4(color_oklabToLinear(p_color.xyz) * a, a);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `origin` | ±1 안팎 | 광원의 위치(`coord_aspect` 단위). 위 가장자리 바로 위(y ≈ 0.6)면 하늘에서 오는 빛으로 보인다. 포인터에 묶으면 손전등이 된다. |
| `count` | 2–40 | 한 바퀴의 빛줄기 수. 8–16이 신의 빛줄기, 30 이상이면 촘촘한 햇살 무늬다. |
| `sharpness` | 1–16 | 높을수록 빛줄기가 가늘고 또렷이 갈라진다. 2–5는 뿌옇고, 8 이상은 선명하다. |
| `falloff` | 0.5–8 | 반지름 방향 감쇠. 낮으면 먼 구석까지 닿고, 3–4면 광원 근처에 머문다. |
| `intensity` | 0–3 | 커버리지 이득. 2를 넘으면 광원 근처에서 빛줄기가 합쳐진다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **5.5×**. `pattern.polarRays`는 2.2×(atan 1회, cos
2회, pow 1회), value noise 깜박임이 2.3×다. 여유 있는 T1이다.

- 정지된 룩이면 깜박임을 빼면 된다. 비용이 거의 절반이 된다.
- 색이 다른 빛줄기 세트(토큰마다 하나)는 세트마다 같은 비용이 또 든다. 두 개면 충분하다.

## 흔한 실수

- **반지름 감쇠가 없다.** 빛줄기가 구석까지 최대 세기로 닿아 바람개비처럼 보인다.
- **각도에 노이즈를 건다.** `noise(vec2(a * k, t))`는 각도가 감기는 곳에 딱딱한 선이 생긴다. 방향을 쓴다.
- **직접 쓴 코사인에 소수 빛줄기 수.** `cos(a * 7.5)`는 ±π에서 만나지 않아 이음매가 생긴다. 조각은 빛줄기 수를 내림한다.
  직접 쓴 변형도 똑같이 한다.
- **어두운 배경에 알파 오버로 빛을 더하거나, 밝은 배경에 가산으로 더한다.** 어두운 페이지에서는 선형 RGB의
  `blend="add"`나 `"screen"`이 빛처럼 보인다. 밝은 페이지에서는 더한 빛이 사라진다. 스케치의 프리멀티플라이드 커버리지를
  유지하거나 `themes: { light: "ink" }`를 쓴다.
- **높은 sharpness의 앨리어싱.** 광원에서 먼 아주 가는 빛줄기는 픽셀보다 가늘어져 돌 때 자글거린다. sharpness를 10쯤
  아래로 두거나 거리에 따라 흐리게 한다.
- **원점 근처의 정밀도.** `atan`과 나눗셈은 `r = 0`에서 불안정하다. 조각은 `d`를 살짝 밀고, 스케치는 `r`을 제한한다.
  직접 쓴 버전도 그래야 한다.

## 조합

- [`idw-points`](idw-points.ko.md) 위에 `blend="screen"`으로 얹으면 신의 빛줄기 히어로다.
- `origin`을 포인터에 묶으면(`{ bind: "pointer", axis: "xy", to: … }`) `cursor-light`가 된다.
- 위에 T2 블룸 레이어로 `composite.mipBloom`을 더하면 광원이 뜨겁게 빛난다.
- 빛줄기를 도형으로 마스크하면([`sdf-ops`](sdf-ops.ko.md)) 창이나 로고에서 빛이 쏟아진다.

## 출처

- The Book of Shaders, "Shapes"(극좌표 도형): https://thebookofshaders.com/07/
- Paper Shaders의 god rays(Apache-2.0. 각도 노이즈와 빛무리를 보려고 읽었고 코드는 옮기지 않았다):
  https://shaders.paper.design/
- Kenny Mitchell, "Volumetric Light Scattering as a Post-Process", GPU Gems 3 13장(이 룩이 흉내 내는 화면 공간 기법):
  https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process
