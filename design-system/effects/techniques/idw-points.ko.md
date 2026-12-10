# 역거리 가중 색점

메시 그라디언트. 색점 몇 개가 떠다니고, 픽셀마다 가까운 점일수록 무겁게 쳐서 색을 평균한다.

## 그리는 것

경계 없이 서로 흘러드는 부드러운 색면이다. 히어로 뒤의 "블롭" 배경, 앱 아이콘 뒤의 은은한 빛, 천천히
색이 바뀌는 카드에 쓴다. [룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는
**메시 블롭**의 생성기이고, **신의 빛줄기 히어로** 밑에 깔리는 `mesh-gradient`이며, **하프톤 인쇄**의 톤
원본이다. 카탈로그의 `mesh-gradient`가 이 기법으로 만들어졌다.

## 원리

점마다 가중치 `1 / d^power`를 준다(`d`는 픽셀과 점 사이 거리). 색에 가중치를 곱해 더하고 가중치 합으로
나눈다. 점 가까이에서는 그 점의 가중치가 압도하므로 점의 색이 그대로 보이고, 점 사이에서는 거리 비율대로
섞인다. `power`는 한 점의 색이 얼마나 멀리 퍼지는지를 정한다. 낮으면 전체가 하나로 번지고, 높으면 경계가
부드러운 칸이 된다. 색은 RGB가 아니라 OKLab에서 평균해야 중간색이 회색으로 죽지 않는다. 점은 픽셀마다가
아니라 프레임마다 한 번, CPU(`cpu` 단계)에서 움직인다. 가중치를 계산하기 전에 좌표를 사인으로 살짝
휘면 둥근 방울이 흔히 기대하는 흐르는 모양이 된다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "idw-points-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Color points blended by inverse distance", ko: "역거리 가중으로 섞이는 색점" },
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-info", "--color-graphic-2", "--color-surface-inverse"], min: 2, max: 8 },
    power: { type: "number", default: 3.5, range: [1, 6] },
    warp: { type: "number", default: 0.08, range: [0, 0.2] },
    speed: { type: "number", default: 0.4, range: [0, 2] },
  },
  extra: { points: { type: "vec2[]", size: 8 } },
  // 프레임마다 한 번: 점마다 자기 리사주 궤적을 따라 움직인다(coord_aspect 단위).
  cpu: (props, frame) => ({
    points: props.colors.map((_, i) => {
      const t = frame.time * props.speed + i * 2.4;
      return [0.42 * Math.cos(t * 0.7 + i), 0.3 * Math.sin(t * 0.9 + 2 * i)];
    }),
  }),
  uses: ["coord.aspect", "pattern.idwPoints", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // 가중치 전에 사인 워프를 살짝: 둥근 방울이 흐르는 모양이 된다.
  p += p_warp * sin(p.yx * 3.0 + c.time * 0.5);
  // 토큰 색은 OKLab으로 들어오므로 평균도 OKLab에서 낸다. 루프는 uniform 배열을 그 자리에서 읽는다.
  // 배열을 지역 변수로 옮기거나 함수에 넘기면 픽셀마다 다시 복사된다.
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 8; i++) {
    if (i >= p_colors_count) break;
    sum += pattern_idwPoint(p, x_points[i], p_colors[i].xyz, p_power);
  }
  return vec4(color_oklabToLinear(pattern_idwBlend(sum)), 1.0);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `colors` | 토큰 2–8개 | 색 하나에 점 하나. 3–5개면 메시로 보이고, 2개면 두 색 그라디언트다. |
| `power` | 1–6 | 한 색이 퍼지는 거리. 2는 하나로 번지고, 3–4가 흔한 메시, 5–6은 경계가 부드러운 칸이다. |
| `warp` | 0–0.2 | 가중 전 사인 휨. 0이면 둥근 방울 그대로, 0.15를 넘으면 모양이 접히기 시작한다. |
| `speed` | 0–2 | 점이 움직이는 속도(`cpu` 단계). 0.2–0.6이 차분하고, 1을 넘으면 산만하다. |
| 점 궤적 | ±0.5 안 | 점을 캔버스 가까이에 둔다. 멀리 밖에 있는 점도 가장자리로 색을 끌어당긴다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): 색 4개 그대로 **9.4×**다(실행마다 9×–12×). 점
6개면 12.6×, 8개면 14.9×로 T1 상한 16×에 가깝다. 점을 빼면 스케치는 2.4×이고(워프, OKLab 변환, 출력 단계),
uniform 배열에서 읽는 점 하나가 1.6×쯤 더한다. `pattern.idwPoints`만 재면 상수 점 6개에 3.3×다. T1이고, 점 4개면
가벼운 레이어 하나를 더 얹을 여유가 있지만 8개면 거의 없다.

- 비용은 점 개수에 비례한다(점마다 `pow` 1회, 나눗셈 1회). 점 4개면 6개의 4분의 3쯤이다.
- uniform 배열은 루프 안에서 바로 읽는다. 지역 배열로 옮기거나 보조 함수에 넘기면 픽셀마다 복사한다. 같은 점
  4개가 그렇게 쓰면 16.8×로 측정됐다.
- 셰이더 안에서 노이즈로 점을 움직이지 않는다. 프레임당 한 번이면 될 값을 픽셀마다 계산하게 된다. `cpu`에서 움직인다.
- 필드가 아주 매끄러워 T2 반해상도 필드로 돌려도 티가 나지 않는다. 다만 위에 비싼 것을 얹지 않는 한 패스를 하나
  더 쓸 이유가 없다.

## 흔한 실수

- **RGB에서 평균한다.** 보색 토큰 사이의 중간이 회색이나 탁한 색이 된다. OKLab에서 평균하고(`pattern_idwPoint`에
  OKLab 값을 넘기면 된다) 마지막에 한 번 변환한다.
- **어두운 색면의 밴딩.** 넓은 영역의 느린 어두운 그라디언트는 8비트에서 계단이 진다. 출력 디더가 처리하므로 따로
  디더를 넣지 않는다. 필드를 8비트 버퍼에 쓸 때는 `finish_dither`를 거친다.
- **점이 너무 가깝다.** 두 점이 몇 픽셀 안으로 붙으면 가중치가 튀어 한 점으로 꼬집힌 모양이 된다. 궤적을 떨어뜨리거나
  `power`를 낮춘다.
- **점이 픽셀 위에 정확히 놓인다.** 조각은 `d = 0`을 막아 두었다. 직접 쓴 버전도 막지 않으면 그 픽셀이 NaN이 된다.
- **프레임레이트에 따라 달라지는 움직임.** 점은 `frame.time`으로 움직인다. 프레임마다 일정량을 더하면 30fps에서
  60fps의 절반 속도가 된다.
- **라이트 테마.** 밝은 페이지에 어두운 토큰의 메시는 무겁다. 라이트 테마에서 밝게 풀리는 토큰을 고르거나(토큰은
  테마마다 따로 풀린다) 불투명도를 낮춘다.

## 조합

- 워프에 [`fbm`](fbm.ko.md)을 더하면(`p += 0.05 * (noise_fbm(p * 4.0, 3) - 0.5)`) 가장자리가 유기적으로 흔들린다.
- 위에 [`polar-rays`](polar-rays.ko.md)를 `blend="screen"`으로 얹으면 신의 빛줄기 히어로가 된다.
- [`halftone-dither`](halftone-dither.ko.md)의 톤으로 넘기면 인쇄 룩이 된다.
- 점 하나를 포인터로 쓸 수 있다. `cpu`에서 `frame.pointer`로 점 하나를 정한다(uv를 `coord_aspect` 단위로 바꾼다).

## 출처

- Shepard, "A two-dimensional interpolation function for irregularly-spaced data", ACM 1968. 역거리 가중
  보간: https://dl.acm.org/doi/10.1145/800186.810616
- Björn Ottosson, "A perceptual color space for image processing"(OKLab): https://bottosson.github.io/posts/oklab/
- Paper Shaders의 mesh gradient(Apache-2.0. 거듭제곱과 워프를 보려고 읽었고 코드는 옮기지 않았다):
  https://shaders.paper.design/mesh-gradient
