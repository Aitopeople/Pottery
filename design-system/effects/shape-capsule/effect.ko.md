# 도형: 캡슐

부호 거리로 그린 끝이 둥근 두꺼운 선분이다. 알약, 어느 각도로든 그은 획, 막대로 쓴다. 혼자서는 흰 커버리지를
그릴 뿐이고, 다른 레이어의 `mask`, 재질이 `shape` prop으로 읽는 윤곽선, `with`로 다른 도형과 합친 모양으로
쓴다.

## 그리는 것

`sdf.capsule`: `from`에서 `to`까지의 선분까지 거리에서 `radius`를 뺀 값(CSS px)을 내고 안쪽은 음수다. 점
두 개면 끝이 둥근 어느 각도의 획이든 된다. 캔버스가 경계를 디바이스 픽셀 1개 폭으로 안티앨리어싱한다.
`with`, `combine`, `smooth`는 `shape-circle`과 같다. 교차한 캡슐 두 개를 `smooth`로 합치면 부드러운 더하기
기호가 된다.

분해: 도형 하나. 기법: 부호 거리 함수, 부드러운 최솟값.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `from` | vec2 | `[0.3, 0.5]` | `pointer`, `scroll`, `intro` | 한쪽 끝. 단위는 `units` |
| `to` | vec2 | `[0.7, 0.5]` | `pointer`, `scroll`, `intro` | 다른 쪽 끝 |
| `radius` | 0–2048 | 0.08 | `scroll`, `intro` | 획 폭의 절반. `uv`·`anchor`에서는 프레임 짧은 변에 대한 비율 |
| `units` | `uv`, `px`, `anchor` | `uv` | — | `shape-circle`과 같다 |
| `with` | shape 레이어의 id | — | — | 합칠 다른 도형(바꾸면 다시 컴파일) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | 두 도형을 합치는 방식 |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | 이음매를 둥글게 하는 폭(CSS px) |

`from`과 `to`에는 `axis: "xy"`인 `pointer` 바인딩을 건다(고정된 점에서 포인터까지의 획). `scroll`이나
`intro` 바인딩을 걸면 두 축이 같은 숫자 하나를 받아 끝점이 대각선을 따라 움직인다. 획을 굵게 하거나 가늘게
하려면 `radius`에 건다.

## 예산

shape, 티어 T1. 읽는 레이어의 셰이더에 합쳐지고 자기 패스는 없다.

## 접근성

도형은 내용을 그리지 않는다.

## 쓰는 곳

- 단어 뒤의 알약 모양 강조, 스크롤에 따라 굵어지는 획, 밑줄 마스크.
- `smooth`로 다른 도형과 합친 부드럽고 손으로 만든 듯한 형태.

## 쓰지 않을 때

- 알약 모양 버튼이나 배지. 요소 자체에 CSS `border-radius: 9999px`를 준다.
- 선분이 여러 개인 경로(포인터 자취). `pointer-stir`와 `trail`이 런타임의 포인터 경로를 읽는다. 캡슐
  레이어를 이어 붙이면 선분마다 레이어 하나를 쓴다.
- 진행 막대. `progress` 컴포넌트가 보조 기술에 값을 전한다.

## 출처

Inigo Quilez의 "2D distance functions"(선분)와 "Smooth minimum"(iquilezles.org)을 읽고 Pottery를 위해 새로
썼다. 코드는 옮기지 않았다.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
