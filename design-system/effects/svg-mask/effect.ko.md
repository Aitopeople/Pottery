# SVG 마스크

같은 출처의 SVG 로고를 도형으로 쓴다. 로고는 이름을 가진 채 DOM에 남고, 캔버스는 로고의 거리장을 한 번 그린다.
`liquid-metal`과 `neon`이 읽는 엣지 그라디언트도 함께 만들어서 브랜드 마크가 빛나거나 크롬이 된다.

## 그리는 것

`data-effect-anchor="<이 레이어의 id>"`가 붙은 요소는 인라인 `<svg>`이거나, 페이지와 같은 출처(또는
`data:`·`blob:` URL)에서 불러온 `<img>`여야 한다. 인라인 SVG는 blob URL로 직렬화하고(`currentColor`는 검정이
되어 채움이 커버리지로 잡힌다), 요소 상자를 `pad`만큼 키운 범위에 맞춰 긴 변 512텍셀 거리장에 그린다. 받아
오는 것은 없다. 다른 출처의 이미지는 콘솔 오류와 함께 거부하고 도형은 비어 있다. 커버리지는 `text-mask`와 같은
텍스처가 된다(전처리).

- R: 윤곽선까지의 부호 거리, ±`pad` px
- G: 엣지 그라디언트. 윤곽선에서 0, 로고의 가장 깊은 곳에서 1로 부드럽게 오른다(거친 격자에서 고운 격자로,
  단계마다 40회 반복하는 푸아송 풀이)
- B: 커버리지

마크업(또는 이미지 주소), 크기, `pad`마다 한 번 만들고 페이지 전체에서 캐시한다. 캔버스가 이 거리장으로 그리는
동안 요소에 `data-effect-live`가 붙으므로, 페이지는 그때만 자기 사본을 숨길 수 있다. `currentColor`로 칠하는
마크라면 `data-effect-live:text-transparent`다.

분해: 전처리 단계가 있는 도형 하나. 기법: 거리 변환, 푸아송 엣지 그라디언트.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `pad` | 4–160 | 32 | — | 거리장이 로고 둘레로 덮는 CSS px. 네온 `glow`의 두 배 이상으로 둔다 |
| `grow` | −32–64 | 0 | `scroll`, `intro`, `pointer` | 윤곽선을 바깥(양수)이나 안으로 옮기는 CSS px |
| `with` | shape 레이어의 id | — | — | 합칠 다른 도형(바꾸면 다시 컴파일) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | 두 도형을 합치는 방식 |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | 이음매를 둥글게 하는 폭(CSS px) |

## 예산

shape, 티어 T1. 픽셀마다 텍스처를 한 번 읽고, 읽는 레이어의 셰이더에 합쳐진다. 거리장은 로고마다 CPU를 한 번
쓴다(512² 거리장에 약 115ms, Node 실측). 약 8ms씩 나눠 프레임 루프 밖에서 돈다. 거리장 해상도는 로고 크기를 따르지 않으므로 CSS
256px쯤을 넘으면 세부가 무뎌진다. 경계를 선명하게 하려면 `liquid-metal`에 같은 도형으로 `mask`를 둔다.

## 접근성

로고는 DOM에 남는다. 효과가 없을 때처럼 인라인 `<svg>`에는 `role="img"`와 `aria-label`을(`<img>`에는
`alt`를) 준다. `text-transparent`는 캔버스가 그리는 동안 `fill-current` 마크의 칠만 없애고 요소와 이름, 포커스 링은
남긴다. `invisible`이나 `display: none`은 트리에서 지우고 캔버스가 그리는 것도 막는다. 뜻이 있는 마크(로고, 아이콘)는
둘레에 대해 3:1이 필요하다. `pottery verify`가 그려진 마크를 정지 프레임의 픽셀로 재고(`text-in-effect`), 일부가
미달하면 직접 보라고 알린다.

## 쓰는 곳

- 히어로나 출시 페이지에서 `liquid-metal`이나 `neon`을 입힌 브랜드 마크.
- 로고 모양 창으로 필드 보이기(`mask`), 로고만 비우기(`maskMode="invert"`).

## 쓰지 않을 때

- CDN이나 다른 출처의 이미지. 읽지 않는다(받아 오지 않고, 캔버스를 오염시키지 않는다). SVG를 인라인으로
  넣거나 자기 출처에서 제공한다.
- 세밀한 일러스트나 사진. 거리장은 윤곽만 담고 세부나 색은 담지 않는다.
- 헤더나 푸터의 작은 로고. 32px 마크에 512² 거리장과 WebGL 컨텍스트는 낭비다.
- 상호작용에 따라 마크업이 바뀌는 로고(SVG 안의 호버 상태). 바뀔 때마다 거리장을 새로 만든다.

## 출처

`text-mask`와 같은 거리장이다(Felzenszwalb, Huttenlocher의 거리 변환, Paper Shaders liquid-metal
전처리(Apache-2.0)의 착상을 따른 푸아송 엣지 그라디언트, 코드는 옮기지 않음). Pottery를 위해 새로 썼다.

- Pedro Felzenszwalb, Daniel Huttenlocher, "Distance Transforms of Sampled Functions", Theory of Computing 8, 2012: https://doi.org/10.4086/toc.2012.v008a019
- Paper Shaders, `liquid-metal`(Apache-2.0. 발상을 따랐고 코드는 옮기지 않았다): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/liquid-metal.ts
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
