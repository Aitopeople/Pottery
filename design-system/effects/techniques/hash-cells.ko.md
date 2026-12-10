# 해시 칸

칸마다 제 주사위를 굴리는 격자다. 별밭, 반짝임, 먼지, 점 격자, 색종이.

## 그리는 것

무작위로 보이지만 프레임이 바뀌어도 제자리에 있는, 흩어진 작은 점 여럿이다. 시차가 있는 별밭, 반짝이는 밤하늘,
사진 위를 떠도는 먼지, 포인터에 반응하는 점 격자에 쓴다.
[룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 **별밭 워프**이고, 스크롤 진행도가
속도를 움직인다. 카탈로그의 `starfield`와 `dot-field`가 이 기법으로 만들어졌다.

## 원리

`floor`로 평면을 단위 칸으로 나눈다. 정수 칸 좌표를 해시해 칸마다 난수 몇 개를 얻는다. 점이 있는지, 칸 안 어디에
있는지, 크기, 색, 반짝임 위상이다. 정수를 해시하므로 한 칸의 모든 픽셀이 같은 값을 얻고, 같은 칸은 어느 프레임,
어느 GPU에서나 같은 별을 준다. 칸 경계 가까운 점은 이웃 칸으로 넘칠 수 있으므로 `pattern_hashCells`는 3×3 이웃을
살펴 가장 밝은 것을 남긴다. 칸을 벗어나지 않는 작고 먼 별은 픽셀당 해시 한 번이면 된다. 점을 칸 가운데에 두고
이웃은 건너뛴다. 배율이 다른 층을 다른 속도로 움직이면 깊이로 보인다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "hash-cells-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Two-depth star field with twinkle", ko: "반짝이는 두 겹 별밭" },
  props: {
    colors: { type: "colors", default: ["--color-fg", "--color-info"], min: 2, max: 2 },
    density: { type: "number", default: 0.3, range: [0, 1] },
    speed: { type: "number", default: 0.3, range: [0, 3], bindable: ["scroll", "scroll-velocity"] },
    twinkle: { type: "number", default: 2, range: [0, 6] },
  },
  uses: ["coord.aspect", "noise.hash", "pattern.hashCells", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // 페이지를 얼마나 오래 열어 두든 좌표가 작게 남도록 흐름을 감는다.
  float drift = mod(c.time * p_speed, 200.0);
  // 가까운 층: 점이 칸 경계를 넘을 수 있으므로 3×3 이웃을 찾는다. 조각에는 시드가 없으니 p를 옮긴다.
  vec2 near = pattern_hashCells(p * 12.0 + vec2(drift, c.seed * 17.0), p_density * 0.5, 0.08, c.time * p_twinkle);
  // 먼 층: 점이 제 칸 안에 머무므로 픽셀당 해시 한 번이면 된다.
  vec2 q = p * 70.0 + vec2(drift * 0.3, 0.0);
  vec2 h = noise_hash22(ivec2(floor(q)) + ivec2(int(c.seed)));
  float px = length(fwidth(q));
  float d = length(fract(q) - 0.25 - 0.5 * h) / px;
  float far = step(h.y, p_density) * clamp(1.5 - d, 0.0, 1.0) * 0.6;
  float a = clamp(near.x + far, 0.0, 1.0);
  vec3 rgb = color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, near.y));
  return vec4(rgb * a, a);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `density` | 0–1 | 점이 있는 칸의 비율. 0.1–0.4는 하늘, 0.7을 넘으면 규칙적인 점 격자다. |
| 배율 | 8–120 | 짧은 변당 칸 수(스케치에서 가까운 층 12, 먼 층 70). 높을수록 점이 작고 촘촘하다. |
| 크기 | 0.02–0.4 | 칸 단위의 점 반지름(가까운 층 0.08). 0.4를 넘으면 점이 3×3 창에 걸려 가장자리가 네모나게 보인다. |
| `speed` | 0–3 | 초당 칸 단위의 흐름. 스크롤 속도에 묶으면 워프 드라이브 룩이다. |
| `twinkle` | 0–6 | 반짝임 빈도. 1–3은 잔잔하고, 5를 넘으면 깜빡인다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **13.7×**.
`pattern.hashCells`는 층 하나에 11.9×(해시 9회, length 9회, sin 9회)라, 온전한 층 둘이면 24×쯤으로 T1을 넘는다.
여기서 먼 층은 해시 한 번(1.2×쯤)이다.

- 3×3 탐색은 점이 경계를 넘을 만큼 클 때만 쓴다. 작은 점은 한 칸만 본다.
- 깊이 층을 늘리면 비용이 곱으로 는다. 여기처럼 3×3 층 하나에 한 칸짜리 먼 층 하나가 T1 예산이다.
- 규칙적인 점 격자(density 1, 흔들림 없음)는 해시가 아예 필요 없다. `fract(p) - 0.5`면 된다.

## 흔한 실수

- **해시로 `fract(sin(dot(cell, k)) * 43758.5)`.** 모바일 GPU에서 반복되고 무늬가 깨지며 GPU마다 결과가 다르다.
  컴파일러가 거부한다. `noise_hash22(ivec2(floor(q)))`를 쓴다.
- **연속 좌표를 해시한다.** `noise_hash21(c.uv)`는 픽셀마다 무관한 노이즈를 주고, 캔버스 크기가 바뀌면 깜빡인다.
  칸(`floor`)을 해시한다.
- **픽셀보다 작은 점.** 픽셀보다 작은 점은 움직일 때 깜빡인다. 조각은 1픽셀쯤보다 작게 그리지 않는다. 직접 쓴 먼
  층은 `fwidth`로 픽셀을 잰다(위처럼).
- **분기 안의 `fwidth`.** 모든 픽셀에서 `pattern_hashCells`를 부르고 결과를 분기에서 쓴다.
- **끝없는 흐름.** `p * 70.0 + c.time * speed`는 칸 안 위치의 정밀도가 떨어질 때까지 커져 별이 떨린다. 눈치채지
  못할 주기로 감는다(`mod`).
- **시드를 잊는다.** 두 캔버스가 똑같이 보인다. `p`를 옮기고(조각은 시드를 받지 않는다) 해시하는 칸에
  `int(c.seed)`를 더한다.
- **라이트 테마.** 흰 페이지에서 밝은 점은 사라진다. 스케치는 전경 토큰(`--color-fg`)과 알파로서의 커버리지를 받으므로,
  밝은 페이지에서는 별이 잉크가 된다.

## 조합

- `speed`를 `scroll-velocity`에 묶고 위에 `chromatic`을 얹으면 **별밭 워프**다.
- `coord_rotate2`로 `p`를 천천히 돌리면 은하 소용돌이가 된다. 중심 가까이 더 세게 돌리면 나선이다.
- 점을 포인터에서 밀어낸다. 칸을 나누기 전에 `p`를 `normalize(p - ptr) * k * exp(-|p - ptr| / r)`만큼 옮긴다.
- 코사인 팔레트([`palettes`](palettes.ko.md))로 id마다 물들이면 색종이가 된다.

## 출처

- The Book of Shaders, "Random"과 "Cellular noise": https://thebookofshaders.com/10/,
  https://thebookofshaders.com/12/
- Jarzynski & Olano, "Hash Functions for GPU Rendering", JCGT 2020: https://www.jcgt.org/published/0009/03/02/
- Nathan Reed, "Hash Functions for GPU Rendering"(요약): https://www.reedbeta.com/blog/hash-functions-for-gpu-rendering/
