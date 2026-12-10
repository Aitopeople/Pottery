# 기법 카드

카탈로그에 원하는 룩의 효과가 없어 `defineEffect`로 직접 쓸 때 읽는다(효과 [README](../README.md)의 "Writing an
effect that is not in the catalog"). 가장 가까운 카탈로그 효과에서 시작하고(`pottery add effect <name> --as
<new-name>`), 룩을 생성기 / 워프 / 색 매핑 / 마스크 / 마감 / 인터랙션으로 나눈 다음, 빠진 부분의 카드를 읽는다.

카드는 모두 같은 절로 되어 있다. 무엇을 그리고 어떤 룩이 쓰는지, 원리, 스케치, 안전 범위가 있는 파라미터, 비용과
등급, 흔한 실수, 다른 카드와의 조합, 출처. 조각 이름은 [`std/REFERENCE.md`](../std/REFERENCE.md)의 이름이고,
비용은 `components/effects/std/costs.ts`와 같은 평탄 기준선의 배수다.

**스케치는 테스트된다.** 스케치마다 `defineEffect({ … })` 호출(평범한 JavaScript, `glsl: SKETCH`)과 그것이 가리키는
GLSL이 있다. `techniques.test.ts`는 카드에서 바로 스케치를 만들어 실제 조각으로 컴파일하고,
`techniques.slow.test.ts`는 헤드리스 Chromium에서 렌더해 비지 않았는지, 두 번 같게 그려지는지 확인한다. 영어와
한국어 카드의 코드는 주석을 빼면 같다. 스케치를 복사해 효과의 출발점으로 삼고, 이름을 바꾸고 자기 props를 준다.

## 룩별

룩은 계획의 [룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) 행이다.

| 룩 | 카드 |
| --- | --- |
| 메시 블롭 | [idw-points](idw-points.ko.md), 가장자리를 유기적으로 하려면 [fbm](fbm.ko.md) |
| 오로라 커튼 | [ribbons](ribbons.ko.md), 색상 흐름은 [palettes](palettes.ko.md), 밝은 밑단은 [curve-glow](curve-glow.ko.md) |
| 신의 빛줄기 히어로 | [idw-points](idw-points.ko.md) 위에 [polar-rays](polar-rays.ko.md) |
| 흐르는 잉크 | [domain-warp](domain-warp.ko.md), [palettes](palettes.ko.md) |
| 실크·크롬 | [tri-warp](tri-warp.ko.md), [palettes](palettes.ko.md) |
| 볼류메트릭 빛 | [volumetric](volumetric.ko.md) |
| 메타볼 | [metaballs](metaballs.ko.md), [palettes](palettes.ko.md). 두께가 일정한 외곽선은 [sdf-ops](sdf-ops.ko.md) |
| 레트로 디더 | [fbm](fbm.ko.md)이나 [domain-warp](domain-warp.ko.md) 위에 [halftone-dither](halftone-dither.ko.md) |
| 하프톤 인쇄 | [idw-points](idw-points.ko.md) 위에 [halftone-dither](halftone-dither.ko.md) |
| 별밭 워프 | [hash-cells](hash-cells.ko.md) |
| 네온 사인 | [sdf-ops](sdf-ops.ko.md) 도형에 [curve-glow](curve-glow.ko.md) |
| 선 다발 | [curve-glow](curve-glow.ko.md) |
| 스크롤 리빌 히어로 | [reveal-masks](reveal-masks.ko.md), 열리는 모양은 [sdf-ops](sdf-ops.ko.md) |
| 3D 물결 그라디언트 | `coord_perspective` 위의 [fbm](fbm.ko.md)이나 [domain-warp](domain-warp.ko.md), [halftone-dither](halftone-dither.ko.md) |
| 리퀴드 메탈 로고 | 도형은 [sdf-ops](sdf-ops.ko.md), 반복되는 띠는 [palettes](palettes.ko.md) |

## 룩의 부분별

| 부분 | 카드 |
| --- | --- |
| 생성기 | [idw-points](idw-points.ko.md), [fbm](fbm.ko.md), [ribbons](ribbons.ko.md), [polar-rays](polar-rays.ko.md), [metaballs](metaballs.ko.md), [hash-cells](hash-cells.ko.md), [curve-glow](curve-glow.ko.md), [tri-warp](tri-warp.ko.md), [volumetric](volumetric.ko.md) |
| 워프 | [domain-warp](domain-warp.ko.md), [tri-warp](tri-warp.ko.md) |
| 색 매핑 | [palettes](palettes.ko.md), [halftone-dither](halftone-dither.ko.md) |
| 도형과 마스크 | [sdf-ops](sdf-ops.ko.md), [reveal-masks](reveal-masks.ko.md), [metaballs](metaballs.ko.md) |

## 비용 한눈에

스케치 전체를 SwiftShader에서 1280×720으로 잰 값이고(`techniques.slow.test.ts`가 표를 출력한다), 평탄 기준선의
배수다. 세 번 잰 중앙값이고, 실행마다 10% 안팎 차이가 난다. 이 기준선은 꼬리 없는 맨 그라디언트로
`std/costs.ts`와 같은 척도이고, 이 척도에서 T1은 16×쯤, T2는 64×쯤까지 허용한다(T2 필드는 반해상도로
렌더한다). verify는 꼬리를 포함한 기준 패스로 재고, 거기서 상한은 8×와 32×다(효과 README의 Budgets).

| 카드 | 종류 | 등급 | 패스 | 비용 |
| --- | --- | --- | ---: | ---: |
| [idw-points](idw-points.ko.md) | generator | T1 | 1 | 9.4× |
| [fbm](fbm.ko.md) | generator | T1 | 1 | 11.7× |
| [domain-warp](domain-warp.ko.md) | generator | T2 | 2 | 15.8× |
| [ribbons](ribbons.ko.md) | generator | T1 | 1 | 7.7× |
| [polar-rays](polar-rays.ko.md) | generator | T1 | 1 | 5.5× |
| [metaballs](metaballs.ko.md) | generator | T1 | 1 | 7.3× |
| [hash-cells](hash-cells.ko.md) | generator | T1 | 1 | 13.7× |
| [curve-glow](curve-glow.ko.md) | generator | T1 | 1 | 9.4× |
| [sdf-ops](sdf-ops.ko.md) | generator | T1 | 1 | 3.9× |
| [palettes](palettes.ko.md) | generator | T1 | 1 | 9.9× |
| [tri-warp](tri-warp.ko.md) | generator | T1 | 1 | 7.1× |
| [volumetric](volumetric.ko.md) | generator | T2 | 2 | 20.9× |
| [halftone-dither](halftone-dither.ko.md) | generator | T1 | 1 | 10.9× |
| [reveal-masks](reveal-masks.ko.md) | pointwise, 배경 위 | T1 | 1 | 9.2× |

## 모든 카드가 되풀이하는 규칙

- 색은 토큰 props에서 오고, OKLab으로 들어오고, OKLab에서 섞고, 빛으로 더할 때는 선형 RGB에서 더한다. 출력 단계가
  sRGB로 인코딩하고 디더한다. 0과 1이 아닌 리터럴로 된 vec3나 vec4는 색 리터럴이고 컴파일러가 경고한다.
- 무작위는 `noise.hash`(정수 PCG)에서 온다. `fract(sin(…))`은 거부된다.
- 움직임은 `c.time`이나 `frame.time`을 따르고, 프레임마다 한 걸음씩 더하지 않는다. 스무딩은 `1 − exp(−dt/τ)`를 쓴다.
- 가장자리는 `fwidth`(`sdf_aastep`, `sdf_fill`)로 하고, 픽셀마다 갈리는 분기보다 먼저 계산한다.
- 더한 빛은 밝은 페이지에서 사라진다. 프리멀티플라이된 커버리지를 돌려주거나, `c.dark`로 분기하고
  `themes: { light: "ink" }`를 선언한다(컴파일러가 둘을 함께 요구한다).
- 예산을 넘으면 옥타브를 줄이고, 그다음 워프 단계를, 그다음 루프 크기를 줄인다. 그래도 넘으면 T2로 선언한다.

## 라이선스

카드는 기법을 우리 말로 설명하고, 표준 조각으로 만든 짧은 GLSL을 직접 쓴다. 출처는 공개된 글과 논문이며 URL로
밝힌다. React Bits(Commons Clause), LYGIA(Prosperity), Shadertoy(따로 표시가 없으면 CC BY-NC-SA)의 코드는
옮기지 않는다. Paper(Apache-2.0)는 살펴봤고 옮기지 않았다.
