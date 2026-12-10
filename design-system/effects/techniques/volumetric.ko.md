# 볼류메트릭 누적

빛을 내고 흡수하는 볼륨 속으로 광선을 진행시키며 빛을 더한다. 플라스마, 빛기둥, 빛나는 안개.

## 그리는 것

깊이가 있는 듯한 빛이다. 꼬이며 올라가는 플라스마 기둥, 빛기둥, 밝은 심이 있는 빛나는 연기에 쓴다.
[룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 **볼류메트릭 빛**이고, 뒤에
블룸이 붙는다. 카탈로그의 `plasma-volume`이 이 기법으로 만들어졌다.

## 원리

픽셀마다 카메라에서 3D 볼륨 속으로 광선을 쏘고, 그 광선을 따라 정해진 횟수만큼 나아간다. 한 걸음마다 그 자리의
볼륨 밀도를 읽는다. 밀도는 빛을 내기도 하고 뒤에 있는 것을 흡수하기도 한다. 투과율 `T`(배경이 아직 얼마나
비치는지, 1에서 시작)를 들고 간다. 걸음마다 색에 `T × 방출 × 밀도 × 걸음`을 더하고 `T`에 `exp(−밀도 × 걸음)`을
곱한다. 끝에서 `1 − T`가 알파다. 이 방출–흡수 모델 덕분에 어떤 배경에서도 동작한다. 어두운 페이지에서는 빛나고,
밝은 페이지에서는 색 있는 안개로 보인다. 밀도 자체는 싼 수식이다. 높이에 따라 단면을 돌려 꼰 부드러운 기둥이다.
심 근처에서는 빛이 더해져 1을 넘으므로 끝에서 한 번 톤 매핑한다. 고정된 걸음 수와, `T`가 0에 가까워지면 일찍
빠져나오는 조건이 비용을 묶어 둔다.

## 스케치

`generator` · `T2` · 반해상도 필드와 합성(패스 2개)

```ts
defineEffect({
  name: "volumetric-sketch",
  kind: "generator",
  tier: "T2",
  description: { en: "A twisting emissive column with absorption", ko: "빛을 내고 흡수하는 꼬인 기둥" },
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-info"], min: 2, max: 2 },
    density: { type: "number", default: 6, range: [1, 20] },
    twist: { type: "number", default: 2.5, range: [0, 6] },
    exposure: { type: "number", default: 1.5, range: [0.2, 4] },
    speed: { type: "number", default: 0.4, range: [0, 2] },
  },
  uses: ["coord.aspect", "coord.rotate2", "finish.tonemap", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // 카메라는 기둥 앞 1.6 단위에 있다. (0과 1이 아닌 리터럴로 쓴 vec3는 컴파일러가 색으로 읽어 경고한다.
  // 배율을 곱한 축은 그렇지 않다.)
  vec3 ro = -1.6 * vec3(0.0, 0.0, 1.0);
  vec3 rd = normalize(vec3(p, 1.0));
  vec3 inner = color_oklabToLinear(p_colors[0].xyz);
  vec3 outer = color_oklabToLinear(p_colors[1].xyz);
  // 걸음 수는 고정한다(T2는 64까지): 깊이 3.2 단위를 40걸음으로.
  float dt = 3.2 / 40.0;
  float trans = 1.0;
  vec3 light = vec3(0.0);
  for (int i = 0; i < 40; i++) {
    vec3 x = ro + rd * (0.2 + float(i) * dt);
    // 올라갈수록 기둥의 단면을 꼰다. 시간 항이 기둥을 돌린다.
    x.xz = coord_rotate2(x.xz, x.y * p_twist + c.time * p_speed);
    // 부드럽고 울퉁불퉁한 기둥: 밀도는 축에서 멀어질수록 줄고, 싼 주기 무늬로 변조한다.
    float r = length(x.xz + 0.12 * vec2(sin(x.y * 5.0), cos(x.y * 4.0)));
    float rho = p_density * exp(-r * r * 30.0) * (0.6 + 0.4 * sin(x.y * 7.0 + 3.0 * x.x));
    // 방출-흡수: 이 걸음이 내는 빛을, 아직 비쳐 보이는 만큼 곱해 더한다.
    light += trans * mix(inner, outer, clamp(r * 4.0, 0.0, 1.0)) * rho * dt;
    trans *= exp(-rho * dt);
    if (trans < 0.01) break;
  }
  float a = 1.0 - trans;
  // 더한 빛을 한 번 톤 매핑한다. 프리멀티플라이드 색은 알파를 넘을 수 없다.
  vec3 rgb = min(finish_tanh(light * p_exposure), vec3(a));
  return vec4(rgb, a);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `density` | 1–20 | 소광. 낮으면 비쳐 보이는 옅은 빛, 높으면 불투명하고 연기 낀 심이다. |
| `twist` | 0–6 | 높이 단위당 꼬임(라디안). 0이면 곧은 기둥, 3–5면 코르크 마개뽑이다. |
| `exposure` | 0.2–4 | 톤 매핑 전의 빛. 밀도가 낮으면 올린다. |
| `speed` | 0–2 | 볼륨의 회전. 0.2–0.6이 차분하다. |
| 걸음 수 | 24–64 | 루프 횟수(스케치에서는 40). 걸음이 적으면 깊이 방향으로 계단(단면)이 진다. T1은 24, T2는 64까지다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **20.9×**. 비용은 걸음 수 × 밀도 함수(여기서는
회전 하나, sin/cos 두 쌍, exp 하나)다. T2라서 필드는 반해상도, 즉 픽셀의 4분의 1로 그려지고, 그 덕분에 40걸음을
감당할 수 있다. 전체 해상도라면 같은 루프가 4배쯤 들어 T2의 64×를 넘는다.

줄일 때는 이 순서를 따른다. 먼저 밀도를 싸게 한다(노이즈 대신 주기 함수). 다음으로 걸음을 줄이고 시작점을 살짝
흔들어(`noise_ign`) 단면을 가린다. 마지막으로 필드 배율(0.35×)을 낮춘다. 루프 안의 노이즈(`noise_perlin3`는
1회에 9.2×)는 걸음 수만큼 곱해진다. 40회면 어떤 예산도 크게 넘는다.

## 흔한 실수

- **투과율 없이 누적한다.** 밀도만 더하면 아무것도 가리지 않는 빛이 되어 밝은 페이지에서 보이지 않는다. 평평한
  덩어리로 포화되기도 한다. `T`를 유지한다.
- **걸음 수가 바뀐다.** 루프에는 상수 상한이 필요하다. `T < 0.01`에서 일찍 빠져나오고, 조건으로 루프를 돌리지 않는다.
- **걸음이 너무 적다.** 단면이 보인다(깊이 방향의 고리나 띠). 시작 거리에 픽셀마다 흔들림을 더하면
  (`noise_ign(gl_FragCoord.xy) * dt`) 단면이 고운 노이즈로 바뀐다.
- **톤 매핑이 없거나, 걸음마다 한다.** 합을 한 번 톤 매핑한다. 걸음마다 매핑하면 심이 납작해진다.
- **필드 안의 그레인.** 반해상도에서 확대되어 흐려진다. 그레인은 위의 전체 해상도 레이어에서 더한다.
- **알파를 넘는 색.** 알파보다 큰 프리멀티플라이드 색은 출력에서 잘린다. 스케치처럼 `rgb ≤ a`를 지킨다.
- **프레임레이트에 따라 달라지는 움직임.** 볼륨은 `c.time`으로 돌린다. 프레임마다 일정량을 더하지 않는다.
- **위치를 리터럴 벡터로 쓴다.** 컴파일러는 `vec3(0.0, 0.0, -1.6)`을 하드코딩한 색으로 읽고 경고한다. 위치는
  배율을 곱한 축(`-1.6 * vec3(0.0, 0.0, 1.0)`)이나 prop으로 쓴다.

## 조합

- 위에 T2 블룸 레이어(`composite.mipBloom`)를 더하면 **볼류메트릭 빛**이다.
- `color_hueRotate`로 광선을 따라 색조를 옮기면 프리즘처럼 터지는 빛이 된다.
- [`fbm`](fbm.ko.md)(2D, 픽셀당 한 번, 루프 밖)으로 픽셀마다 밀도를 싸게 바꾼다.
- 위에 [`polar-rays`](polar-rays.ko.md)를 얹으면 심에서 뻗어 나가는 빛살이 된다.

## 출처

- Nelson Max, "Optical Models for Direct Volume Rendering", IEEE TVCG 1995(방출–흡수):
  https://doi.org/10.1109/2945.468400
- Inigo Quilez, "raymarching distance fields"(고정 걸음 진행, 조기 종료): https://iquilezles.org/articles/raymarchingdf/
- Kenny Mitchell, "Volumetric Light Scattering as a Post-Process", GPU Gems 3 13장(싼 화면 공간
  대안): https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process
