# 도형: 고리

부호 거리로 그린 고리, 또는 끝이 둥근 고리의 호다. 진행 고리, 궤도, 외곽선으로 쓴다. 혼자서는 흰 커버리지를
그릴 뿐이고, 다른 레이어의 `mask`, 재질이 `shape` prop으로 읽는 윤곽선, `with`로 다른 도형과 합친 모양으로
쓴다.

## 그리는 것

고리 전체는 `sdf.ring`, 360도 미만은 `sdf.arc`다. 반지름 `radius`인 원 둘레의 폭 `thickness`인 띠까지의
거리(CSS px)를 내고 안쪽은 음수다. `arc`는 그리는 각도, `angle`은 호의 가운데가 향하는 방향(90: 위)이라서 호는
그 지점에서 양쪽으로 똑같이 자란다. `arc`가 0이면 아무것도 그리지 않는다. 캔버스가 경계를 디바이스 픽셀 1개
폭으로 안티앨리어싱한다. `with`, `combine`, `smooth`는 `shape-circle`과 같다.

분해: 도형 하나. 기법: 부호 거리 함수, 부드러운 최솟값.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `center` | vec2 | `[0.5, 0.5]` | `pointer`, `scroll`, `intro` | 중심. 단위는 `units` |
| `radius` | 0–4096 | 0.3 | `pointer`, `scroll`, `intro` | 띠 가운데까지의 반지름 |
| `thickness` | 0–1024 | 0.04 | `scroll`, `intro` | 띠의 폭 |
| `arc` | 0–360 | 360 | `scroll`, `intro`, `pointer` | 그리는 각도. 360이면 고리 전체 |
| `angle` | −360–360 | 90 | `scroll`, `time` | 호의 가운데가 향하는 각도(0: 오른쪽, 90: 위) |
| `units` | `uv`, `px`, `anchor` | `uv` | — | `shape-circle`과 같다. `uv`·`anchor`에서 크기는 프레임 짧은 변에 대한 비율 |
| `with` | shape 레이어의 id | — | — | 합칠 다른 도형(바꾸면 다시 컴파일) |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | 두 도형을 합치는 방식 |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | 이음매를 둥글게 하는 폭(CSS px) |

위에서 시작해 시계 방향으로 차오르는 진행 고리는 같은 소스로 `arc`를 `[0, 360]`, `angle`을 `[90, -90]`에
바인딩한다. 그러면 호가 자라는 동안 시작점이 위에 머문다(`ScrollProgress` 스토리). `angle`에 `time` 바인딩을
걸면 호가 돈다.

## 예산

shape, 티어 T1. 읽는 레이어의 셰이더에 합쳐지고 자기 패스는 없다. prop에 바인딩을 걸 때만 움직인다.

## 접근성

도형은 내용을 그리지 않는다. 진행을 보여 주는 고리는 장식이다. 그 값은 페이지에 텍스트나
`meter`/`progressbar`로 둔다.

## 쓰는 곳

- 스크롤 장면 위의 진행 고리, 아이콘 둘레의 궤도, 히어로의 회전 표시(`angle`에 `time`).
- `neon`의 `shape`로: 네온 고리.

## 쓰지 않을 때

- 값을 보여 주는 유일한 수단으로. 캔버스는 장식(`aria-hidden`)이라 보조 기술에는 값이 전해지지 않는다.
- 앱의 로딩 표시. `spinner` 컴포넌트가 접근 가능하고 WebGL 컨텍스트도 쓰지 않는다.
- 움직이지 않는 고리. CSS `border`와 `border-radius`는 비용이 없다.

## 출처

Inigo Quilez의 "2D distance functions"(고리, 호)와 "Smooth minimum"(iquilezles.org)을 읽고 Pottery를 위해
새로 썼다. 코드는 옮기지 않았다.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
