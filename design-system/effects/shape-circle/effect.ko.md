# 도형: 원

부호 거리로 그린 원이다. 혼자서는 흰 커버리지를 그릴 뿐이고, 다른 레이어의 `mask`, 재질(`neon`,
`liquid-metal`)이 `shape` prop으로 읽는 윤곽선, `with`로 다른 도형과 합친 모양으로 쓴다.

## 그리는 것

`sdf.circle`: 픽셀마다 원의 윤곽선까지의 거리(CSS px)를 낸다. 안쪽은 음수다. 캔버스는 도형의 거리를 디바이스
픽셀 1개 폭으로 안티앨리어싱한 커버리지로 바꾸므로 크기와 픽셀 비율이 달라도 경계가 선명하다. `with`에 다른
shape 레이어를 이름으로 주면 합친다. `union`(`sdf.smin`, `smooth` px만큼 둥글게), `subtract`(이 도형에서
다른 도형을 뺌), `intersect`가 있다.

분해: 도형 하나. 기법: 부호 거리 함수, 부드러운 최솟값.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `center` | vec2 | `[0.5, 0.5]` | `pointer`, `scroll`, `intro` | 중심. 단위는 `units` |
| `radius` | 0–4096 | 0.25 | `pointer`, `scroll`, `intro` | `uv`·`anchor` 단위에서는 프레임 짧은 변에 대한 비율, `px`에서는 CSS px |
| `units` | `uv`, `px`, `anchor` | `uv` | — | `uv`: 캔버스 위 0–1, y 위쪽. `px`: 캔버스 왼쪽 아래 기준 CSS px. `anchor`: `data-effect-anchor="<이 레이어의 id>"`가 붙은 요소의 상자 위에서 `uv`와 같다 |
| `with` | shape 레이어의 id | — | — | 합칠 다른 도형. 셰이더 구조의 일부라서 바꾸면 다시 컴파일한다 |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | 두 도형을 합치는 방식 |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | 이음매를 둥글게 하는 폭(CSS px). 0이면 딱 떨어진다 |

`vec2` prop에는 `axis: "xy"`인 `pointer` 바인딩을 건다. `vec2`에 `scroll`이나 `intro` 바인딩을 걸면 두 축이
같은 숫자 하나를 받으므로, 원을 키우거나 줄이려면 `radius`에 건다.

## 예산

shape, 티어 T1. 읽는 레이어의 셰이더에 합쳐지고 자기 패스는 없다. 픽셀마다 거리 하나를 계산한다. 움직이는
값을 읽지 않으므로 혼자서는 프레임 루프를 돌리지 않는다. `units="anchor"`는 캔버스가 마운트될 때와 크기가
바뀔 때만 요소의 상자를 재고, 프레임 루프에서는 재지 않는다.

## 접근성

도형은 내용을 그리지 않는다. `units="anchor"`일 때 기준 요소는 자기 텍스트와 역할을 가진 채 DOM에 남는다.

## 쓰는 곳

- `mask`로: 그라디언트 위 둥근 초상, 둥근 창(`maskMode="invert"`).
- `neon`이나 `liquid-metal`의 `shape`로: 빛나는 고리, 금속 동전.
- `smooth`로 다른 원이나 캡슐과 합쳐 한 덩어리로 읽히는 부드러운 형태.

## 쓰지 않을 때

- 그냥 둥근 요소. CSS `border-radius: 9999px`는 비용이 없다.
- 원이 많을 때(점 격자, 입자). 해시 셀 격자 생성기가 한 번에 수천 개를 그린다.
- 사진이나 DOM 요소를 자를 때. 여기 마스크는 같은 캔버스 안의 레이어만 자른다. 페이지 내용에는 CSS
  `clip-path`나 `mask-image`를 쓴다.

## 출처

Inigo Quilez의 글 "2D distance functions"와 "Smooth minimum"(iquilezles.org)을 읽고 Pottery를 위해 새로
썼다. 코드는 옮기지 않았다.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
