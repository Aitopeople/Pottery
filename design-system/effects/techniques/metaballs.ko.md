# 메타볼

필드가 서로 더해지는 방울이라 가까워지면 녹아 붙는다. 라바 램프, 끈적한 버튼, 액체 방울.

## 그리는 것

움직이며 매끄럽게 합쳐지고 갈라지는, 가장자리가 또렷한 둥근 도형이다.
[룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 **메타볼**이고, `gradient-map`을 쓰며
포인터가 공 하나로 더해진다. 카탈로그의 `metaballs`가 이 기법으로 만들어졌다.

## 원리

공마다 중심에서 1이고 반지름에서 0으로 부드럽게 떨어지는 필드를 낸다. `(1 − d²/r²)³`이다. 모든 공의 필드를 더하고, 합이
문턱값을 넘는 곳에 도형을 그린다. 멀리 떨어진 두 공은 각자 자기 원에서 문턱값을 넘는다. 둘이 가까워지면 사이 틈에서
필드가 더해져 틈도 문턱값을 넘고, 둘 사이에 목이 생긴다. 커널은 반지름에서 정확히 0이 되므로 먼 공은 눈에 보이는 영향이
없고 합도 한없이 커지지 않는다. 합은 거리가 아니어서 가장자리 폭이 고르지 않다. `sdf_aastep`은 `fwidth`로 필드 자체의
기울기를 재므로 그래도 1픽셀 가장자리를 낸다. 공은 프레임마다 한 번 CPU에서 움직이고, 포인터를 공 하나로 더할 수 있다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "metaballs-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Merging blobs with the pointer as one more ball", ko: "포인터도 공 하나로 더해지는, 서로 녹아드는 방울" },
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-graphic-2"], min: 2, max: 2 },
    count: { type: "int", default: 5, range: [1, 7] },
    size: { type: "number", default: 0.17, range: [0.05, 0.3] },
    threshold: { type: "number", default: 0.4, range: [0.2, 0.6] },
    speed: { type: "number", default: 0.5, range: [0, 2] },
  },
  extra: { balls: { type: "vec3[]", size: 8 }, count: { type: "int" } },
  // 프레임마다 한 번: 공의 중심(coord_aspect 단위)과 반지름. 포인터가 있으면 마지막 공이 된다.
  cpu: (props, frame) => {
    const balls = [];
    for (let i = 0; i < props.count; i++) {
      const t = frame.time * props.speed * (0.6 + 0.1 * i) + i * 1.7;
      balls.push([0.32 * Math.cos(t), 0.22 * Math.sin(t * 1.3 + i), props.size * (0.8 + 0.1 * (i % 3))]);
    }
    const [u, v] = frame.pointer;
    if (u >= 0) {
      const aspect = frame.res[0] / frame.res[1];
      const s = Math.max(aspect, 1 / aspect);
      balls.push([(u - 0.5) * (aspect >= 1 ? s : 1), (v - 0.5) * (aspect >= 1 ? 1 : s), props.size]);
    }
    return { balls, count: balls.length };
  },
  uses: ["coord.aspect", "pattern.metaball", "sdf.aastep", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float f = pattern_metaballs(p, x_balls, x_count);
  // 어떤 배율에서도 1픽셀 가장자리: 필드 자체의 기울기를 fwidth로 잰다.
  float inside = sdf_aastep(p_threshold, f);
  // 필드 안쪽으로 얼마나 깊은지로 칠한다. 합쳐진 방울의 중심은 둘째 색이 된다.
  vec3 lab = mix(p_colors[0].xyz, p_colors[1].xyz, smoothstep(p_threshold, p_threshold + 0.8, f));
  return vec4(color_oklabToLinear(lab) * inside, inside);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `count` | 1–7 | 움직이는 공 수(한 칸은 포인터 몫으로 남긴다). 4–6이면 자주 합쳐진다. |
| `size` | 0.05–0.3 | 짧은 변 단위의 커널 반지름. 그려지는 원은 더 작다. 대략 `size · sqrt(1 − threshold^(1/3))`이다. |
| `threshold` | 0.2–0.6 | 가장자리의 위치. 낮으면 일찍 합쳐지는 통통하고 끈적한 방울, 높으면 작고 따로 떨어진 방울이다. |
| `speed` | 0–2 | `cpu` 단계의 이동 속도. 1을 넘으면 합쳐지는 것이 충돌처럼 보인다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **7.3×**. `pattern.metaball`은 공 6개에
5.2×이고(공마다 내적 1회, 세제곱 1회), 가장자리가 1.3×다. T1이다.

- 비용은 공 개수에 비례한다. 상한은 8이다.
- Paper의 메타볼은 공을 20개까지 쓰지만 따라 하지 않는다. 8을 넘으면 유니폼 배열과 루프만 커지고 룩은 달라지지 않는다.

## 흔한 실수

- **`step`으로 문턱을 자른다.** 가장자리가 계단처럼 깨진다(이펙트 캔버스에는 MSAA가 없다). `sdf_aastep(threshold, f)`를
  쓴다.
- **필드를 거리로 다룬다.** 고정된 필드 값에서 그린 선은 굵기가 고르지 않다. 굵기가 일정한 윤곽선이 필요하면 진짜 SDF
  원을 만들어 `sdf_smin`으로 합친다([`sdf-ops`](sdf-ops.ko.md)).
- **분기 안의 `fwidth`.** `sdf_aastep`은 모든 픽셀에서 돌아야 한다. 먼저 계산하고 나중에 분기한다.
- **셰이더에서 공을 움직인다.** 위치는 모든 픽셀에서 같다. `cpu`에서 계산한다.
- **프레임레이트에 따라 달라지는 따라가기.** 공이 프레임마다 `pos += (target − pos) * 0.1`로 포인터를 쫓으면 60fps에서
  30fps의 두 배로 빠르다. 런타임이 부드럽게 다듬은 포인터를 쓰거나, `frame.dt`로 `1 − exp(−dt/τ)`를 쓴다.
- **uv 그대로의 포인터 좌표.** `frame.pointer`는 uv다(포인터가 없으면 −1). 스케치처럼 공과 같은 단위로 바꾼다.

## 조합

- 두 색 대신 토큰 램프(`color_ramp(f, …)`)로 필드를 칠하면 그라디언트 맵 룩이 된다([`palettes`](palettes.ko.md)).
- 도형을 다른 레이어의 마스크로 쓴다(`id` + `mask`). 예를 들어 방울 안에만 노이즈를 넣는다.
- 테두리 빛을 더한다. 필드에는 `sdf_stroke`가 맞지 않는다. `inside - sdf_aastep(threshold + 0.1, f)`를 쓴다.
- 아래에 `warp` 레이어(소용돌이)를 두면 모든 방울이 함께 휜다.

## 출처

- Jim Blinn, "A Generalization of Algebraic Surface Drawing", ACM TOG 1982(blobby objects):
  https://dl.acm.org/doi/10.1145/357306.357310
- Wyvill, McPheeters & Wyvill, "Data structure for soft objects", The Visual Computer 1986(`(1 − d²/r²)³`이 속한 유계
  커널 계열): https://link.springer.com/article/10.1007/BF01900346
- Inigo Quilez, "smooth minimum"(SDF 대안): https://iquilezles.org/articles/smin/
