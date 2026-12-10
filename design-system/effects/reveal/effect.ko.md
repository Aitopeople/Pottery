# 리빌

아래 레이어를 가리는 마스크. 모양 안에서는 레이어가 보이고, 밖에서는 캔버스가 투명해 페이지가 비친다.
`open`(0–1)은 모양이 얼마나 열렸는지이며 `intro`나 `scroll` 바인딩을 받는다. 그래서 무대 전체를 여는
리빌을 셰이더에서 그린다. 스크롤 장면은 프레임마다 무대 전체를 다시 칠하는 `clip-path` 애니메이션 대신
이것을 쓴다.

## 그리는 것

픽셀마다 CSS px 단위의 부호 거리 하나를 구하고, `softness`만큼 넓은 부드러운 계단(디바이스 픽셀 하나보다
좁아지지 않는다)으로 덮임 정도로 바꾼다. 아래 레이어에 그 값을 알파까지 곱한다.

| `shape` | `open` 0 | `open` 1 |
| --- | --- | --- |
| `circle` | 아무것도 없음 | `center`에서 가장 먼 모서리를 지나는 원 |
| `rounded-box`(기본값) | `center`에 캔버스의 `start` 비율만 한 상자, 모서리 `radius` | 캔버스 전체, 각진 모서리, 가운데 |
| `wipe` | 아무것도 없음 | 곧은 경계가 `angle` 방향으로 캔버스를 가로지른 뒤 |
| `dissolve` | 아무것도 없음 | 모든 픽셀. 각 픽셀은 두 옥타브 value noise 값을 `open`이 넘을 때 보인다 |

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `shape` | `circle`, `rounded-box`, `wipe`, `dissolve` | `rounded-box` | — | 마스크 모양. 셰이더 소스의 일부라 바꾸면 다시 컴파일한다 |
| `open` | 0–1 | 1 | `intro`, `scroll` | 모양이 열린 정도 |
| `center` | uv 0–1 | [0.5, 0.5] | — | 원과 상자가 시작하는 곳(y는 위쪽) |
| `start` | 각 0–1 | [0.6, 0.5] | — | `rounded-box`: `open` 0일 때 너비와 높이. 캔버스에 대한 비율 |
| `radius` | 0–160 | 24 | — | `rounded-box`: `open` 0일 때 모서리 반지름(CSS px). `open` 1에서 0 |
| `angle` | 0–360 | 90 | — | `wipe`: 나아가는 방향(도). 90은 위쪽 |
| `scale` | 16–480 | 96 | — | `dissolve`: 노이즈 무늬 크기(CSS px) |
| `softness` | 0–64 | 1 | — | 가장자리 폭(CSS px). 1이면 또렷하다 |

## 예산

pointwise, 티어 T1. 픽셀마다 거리 하나(`dissolve`는 value noise 두 번)를 구하고, 아래 레이어의 셰이더에
접혀 들어간다(자기 패스가 없다). 시간을 읽지 않으므로 `scroll` 바인딩이면 페이지가 스크롤될 때만,
`intro` 바인딩이면 인트로가 끝날 때까지만 그린다. 동작 줄이기에서는 두 바인딩 모두 끝값을 쓴다. `to`가
1로 끝나는 마스크는 처음부터 다 열려 있다.

## 쓰는 곳

- 스크롤 장면에서 무대 전체를 여는 리빌(`scene-expand`). 카드 크기의 `rounded-box`가 장면을 따라 무대로
  커진다. `open={{ bind: "scroll", scene, to: [0, 1] }}`.
- 등장 효과. 히어로 캔버스가 처음 보일 때 `intro` 바인딩을 건 `circle`이나 `wipe`.
- 가리는 레이어들의 맨 위에 둔다. 마스크 밖의 페이지에도 그레인을 얹으려면 `grain`보다 아래에 둔다.

## 쓰지 않을 때

- DOM 콘텐츠를 숨기거나 보이려고. 마스크는 캔버스 자신의 레이어만 가린다. 글자와 컨트롤은 `open`이
  얼마든 문서에 있고 읽히고 포커스된다.
- 앱 화면. 리빌은 마케팅용 연출이다. 앱의 상태 변화는 모션 토큰을 쓴다.
- `open`을 `time`에 묶거나 스타일로 반쯤 열어 둘 때. 끝나지 않는 마스크는 깨진 이미지처럼 보인다.
  질감으로 쓰는 `dissolve`는 예외지만, 그때는 움직이지 않아야 한다.

## 출처

Inigo Quilez의 글에 나오는 부호 거리 함수(원, 둥근 상자)와 The Book of Shaders의 value noise를 바탕으로
Pottery를 위해 새로 썼다. 덮임 계단은 일반적인 `fwidth` 안티에일리어싱이다.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- The Book of Shaders, "Noise": https://thebookofshaders.com/11/
