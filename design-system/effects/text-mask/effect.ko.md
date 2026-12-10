# 텍스트 마스크

페이지의 텍스트를 도형으로 쓴다. 제목은 DOM에 진짜 텍스트로 남아 평소처럼 읽히고, 선택되고, 번역된다.
캔버스는 그 글자의 사본을 거리장으로 그리고, 다른 레이어가 이를 `mask`나 재질의 윤곽선으로 쓴다(제목 안의
그라디언트, 네온이나 금속 글자).

## 그리는 것

`data-effect-anchor="<이 레이어의 id>"`가 붙은 요소(캔버스에서 가장 가까운 것)를 `document.fonts.ready` 뒤에
Canvas2D로 한 번 그린다. 페이지가 배치한 자리에 단어별로, 그 요소의 계산된 글꼴로 그린다. 글꼴은 받아 오지
않는다. 커버리지는 텍스처가 된다(전처리, `runtime/preprocess.ts`).

- R: 윤곽선까지의 부호 거리, ±`pad` px(안팎으로 구한 정확한 유클리드 거리 변환)
- G: 엣지 그라디언트. 윤곽선에서 0, 글자의 가장 두꺼운 곳에서 1(푸아송 풀이). `liquid-metal`이
  `p_shape_edge`로 읽는다
- B: 커버리지

거리장은 텍스트 상자를 `pad`만큼 키운 범위를 CSS px당 최대 2텍셀, 긴 변 최대 1024텍셀로 덮는다. 텍스트, 글꼴,
크기마다 한 번 만들고 페이지 전체에서 캐시하며(8개), 글꼴 로딩이 끝나거나 레이아웃이 텍스트 크기를 바꾸면 다시
만든다. 준비되기 전에는 도형이 비어 있고, 정지 프레임은 준비될 때까지 기다린다.

캔버스가 이 거리장으로 그리는 동안 요소에 `data-effect-live`가 붙으므로, 페이지는 그때만 자기 사본을 숨긴다:
`data-effect-live:text-transparent`. WebGL이 없거나, 컨텍스트를 잃었거나, 포스터일 때는 속성이 없으므로
텍스트가 평소처럼 보인다.

분해: 전처리 단계가 있는 도형 하나. 기법: 거리 변환(Felzenszwalb, Huttenlocher), 푸아송 엣지 그라디언트.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `pad` | 4–160 | 48 | — | 거리장이 텍스트 둘레로 덮는 CSS px. 네온 `glow`의 두 배 이상으로 둔다. 바꾸면 거리장을 다시 만든다 |
| `grow` | −32–64 | 0 | `scroll`, `intro`, `pointer` | 윤곽선을 바깥(양수)이나 안으로 옮기는 CSS px |
| `with` | shape 레이어의 id | — | — | 합칠 다른 도형(바꾸면 다시 컴파일) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | 두 도형을 합치는 방식 |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | 이음매를 둥글게 하는 폭(CSS px) |

## 예산

shape, 티어 T1. 픽셀마다 텍스처를 한 번 읽고, 읽는 레이어의 셰이더에 합쳐지며 자기 패스는 없다. 거리장은
텍스트마다 CPU를 한 번 쓴다. 디스플레이 제목(1024 × 300 거리장)에 약 120ms(Node 실측)이고, 약 8ms씩 나눠
돌려 그사이 입력과 프레임이 멈추지 않는다. 프레임 루프 밖에서 돈다.
움직이는 값을 읽지 않는다. `grow`에 바인딩을 걸면 움직인다.

## 접근성

텍스트는 요소와 역할을 가진 채 DOM에 남는다. 스크린 리더, 선택, 페이지 내 찾기, 번역, 확대가 모두 그대로
된다. 글자만 숨기고(`text-transparent`. 선택 영역과 포커스 링은 그대로 보인다. `opacity-0`은 그것까지 숨기고,
`invisible`이나 `display: none`은 캔버스가 그리는 것도 막는다), 그것도 캔버스가 그리는 동안뿐이다. 캔버스 사본은 페이지
레이아웃을 따르므로 텍스트와 함께 줄이 바뀌고 크기가 바뀐다.

그려진 글자에도 여느 글자와 같은 대비가 필요하다. 둘레에 대해 4.5:1, 큰 글자는 3:1이다. `pottery verify`가 정지
프레임의 픽셀로 잰다(`text-in-effect`). 글자 안쪽 픽셀마다 바로 옆 배경과 비교한다. 글자는 글자용으로 만든 색
(`--color-fg`, `--color-primary-fg` 같은 `*-fg` 토큰)으로 채운다. 라이트 테마에서 밝은 색을 지나가는 필드는 그
부분의 글자가 미달한다.

## 쓰는 곳

- 그라디언트나 움직이는 필드로 채운 디스플레이 제목(`mask`), 그 위의 `neon`이나 `liquid-metal`.
- 짧은 텍스트: 제목, 단어, 숫자.

## 쓰지 않을 때

- 본문, 한두 줄보다 긴 글. 거리장은 요소마다 텍스처 하나이고, 채운 글자는 읽기 더 어렵다.
- 움직이지 않는 그라디언트 글자. CSS `background-clip: text`는 캔버스가 필요 없다.
- 자주 바뀌는 텍스트(카운터, 실시간 값). 텍스트가 바뀔 때마다 CPU에서 거리장을 새로 만든다.
- 페이지가 아직 불러오지 않은 글꼴의 텍스트. 글꼴이 올 때까지 대체 글꼴로 그린다.

## 출처

거리 변환: P. Felzenszwalb, D. Huttenlocher, "Distance Transforms of Sampled Functions"(Theory of
Computing, 2012). 엣지 그라디언트는 도형 안에서 ∇²u = −1을 거친 격자에서 고운 격자로 야코비 반복으로 푼다.
Paper Shaders의 liquid-metal 전처리(Apache-2.0)의 착상을 따랐고 코드는 옮기지 않았다. Pottery를 위해 새로
썼다.

- Pedro Felzenszwalb, Daniel Huttenlocher, "Distance Transforms of Sampled Functions", Theory of Computing 8, 2012: https://doi.org/10.4086/toc.2012.v008a019
- Paper Shaders, `liquid-metal`(Apache-2.0. 발상을 따랐고 코드는 옮기지 않았다): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/liquid-metal.ts
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
