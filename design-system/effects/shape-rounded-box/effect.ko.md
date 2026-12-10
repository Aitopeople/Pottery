# 도형: 둥근 사각형

부호 거리로 그린 모서리가 둥근 사각형이다. 카드와 창의 마스크, 프레임, 알약 모양으로 쓴다. 혼자서는 흰
커버리지를 그릴 뿐이고, 다른 레이어의 `mask`, 재질이 `shape` prop으로 읽는 윤곽선, `with`로 다른 도형과
합친 모양으로 쓴다.

## 그리는 것

`sdf.roundedBox`: 크기 `size`, 모서리 반지름 `radius`인 사각형까지의 거리(CSS px)를 내고 안쪽은 음수다.
반지름은 짧은 변의 절반에서 잘리므로 반지름을 크게 주면 알약이 된다. 캔버스가 경계를 디바이스 픽셀 1개 폭으로
안티앨리어싱한다. `units="anchor"`와 `size={[1, 1]}`이면 기준 요소의 상자를 정확히 덮으므로 필드가 카드의
상자를 그대로 채운다. `with`, `combine`, `smooth`는 `shape-circle`과 같다.

분해: 도형 하나. 기법: 부호 거리 함수, 부드러운 최솟값.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `center` | vec2 | `[0.5, 0.5]` | `pointer`, `scroll`, `intro` | 중심. 단위는 `units` |
| `size` | vec2 | `[0.6, 0.5]` | `scroll`, `intro` | 너비와 높이. `uv`·`anchor`에서는 프레임 너비·높이에 대한 비율 |
| `radius` | 0–2048 | 0.06 | `scroll`, `intro` | 모서리 반지름. `uv`·`anchor`에서는 프레임 짧은 변에 대한 비율. 상자 짧은 변의 절반까지 |
| `units` | `uv`, `px`, `anchor` | `uv` | — | `shape-circle`과 같다 |
| `with` | shape 레이어의 id | — | — | 합칠 다른 도형(바꾸면 다시 컴파일) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | 두 도형을 합치는 방식 |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | 이음매를 둥글게 하는 폭(CSS px) |

`size`에 `scroll`이나 `intro` 바인딩을 걸면 두 축이 같은 숫자 하나를 받는다. 상자를 움직이려면 `radius`에
바인딩하거나(사각형에서 알약으로, `ScrollBound` 스토리) 도형 두 개를 쓴다.

## 예산

shape, 티어 T1. 읽는 레이어의 셰이더에 합쳐지고 자기 패스는 없다. `units="anchor"`는 캔버스가 마운트될 때와
크기가 바뀔 때만 요소의 상자를 재고, 프레임 루프에서는 재지 않는다.

## 접근성

도형은 내용을 그리지 않는다. `units="anchor"`일 때 기준 카드는 자기 텍스트와 역할을 가진 채 DOM에 남는다.
카드의 글자는 캔버스가 그리는 것 위에서도 대비를 지켜야 하고, `pottery verify`가 이를 검사한다
(`text-over-effect`).

## 쓰는 곳

- 카드나 창 안에만 색 필드나 유리를 둘 때(`units="anchor"`).
- 히어로를 두르는 프레임(`maskMode="invert"`), 네온 간판의 테두리(`neon`의 `shape`).

## 쓰지 않을 때

- DOM 요소의 모서리를 둥글게 할 때. CSS `border-radius`가 공짜로 하고, 이 도형의 모서리와 똑같다.
- 그라디언트로 채우기만 하면 되는 상자. CSS 그라디언트 배경은 캔버스가 필요 없다.
- 상자가 많을 때(타일 격자). 여기서는 상자 하나가 레이어 하나다. 타일은 생성기로 그린다.

## 출처

Inigo Quilez의 "2D distance functions"(둥근 사각형)와 "Smooth minimum"(iquilezles.org)을 읽고 Pottery를
위해 새로 썼다. 코드는 옮기지 않았다.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
