# 메시 그라디언트

부드러운 색면이 서로 흘러든다. 토큰 색을 최대 8개까지 하나씩 맡은 점들이 캔버스 위를 천천히 떠돌고, 중간
색이 흐려지지 않게 섞인다. 프리미엄 히어로 배경의 기본형이다.

## 그리는 것

점 8개가 느린 리사주 궤적을 따라 움직인다. 위치는 CPU에서 프레임마다 한 번 계산한다(`cpu` → `x_anchors`).
그중 `count`개가 참여한다. 픽셀마다 점 색을 OKLab에서 역거리 가중(1/d^3.5)으로 평균하므로 두 파랑이 만나면
회색이 아니라 파랑이 된다. 가중 전에 사인 워프 두 번이 서로 엇갈리며 좌표를 접는다. 가운데가
가장 세고 가장자리는 잔잔해서 색이 길고 느린 곡선으로 늘어난다. 스월은 반경에 비례하는 각도로 필드를 돌린다.
점은 색을 차례로 맡는다. 기본값은 점 4개에 색 4개라 한 번씩 나오고, 점이 6개면 처음 두 색이 한 번 더 나온다.

분해: 생성기 하나(워프, 색 매핑, 섞기가 안에 있다). 기법: 역거리 가중.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `colors` | 토큰 변수 2–8개 | `--color-decor-1-soft`, `--color-surface`, `--color-decor-1`, `--color-decor-2` | — | 점들이 차례로 맡는 색 |
| `count` | 2–8 | 4 | — | 참여하는 점 수. 8회 루프에 런타임 게이트를 건 값이라 바꿔도 다시 컴파일하지 않는다 |
| `swirl` | −1–1 | 0.1 | `pointer`, `scroll` | 가장자리로 갈수록 커지는 회전. 음수면 반대로 돈다 |
| `distortion` | 0–1 | 0.8 | `scroll`, `intro` | 사인 워프 두 번의 세기. 0이면 둥글고 잔잔한 색면, 1이면 가장 깊게 접힌다 |
| `speed` | 0–2 | 0.6 | — | 점이 떠도는 속도 |

기본 팔레트는 글을 받치는 색 면용 토큰인 `--color-decor-1`과 그 `-soft` 단계, `--color-decor-2`이고, 그 사이를
`--color-surface`가 비워 준다. 테마에 따라 바뀐다. 라이트 테마에서는 옅은 파랑과 흰색, 다크 테마에서는 짙은 파랑,
남색, 검정에 가까운 색이다. 어느 색
위에서도 `text-fg`가 8.5:1 이상으로 읽히고, `text-fg-subtle`은 soft 단계 위에서만 4.5:1이다. 그러니 보조 글은 이
필드 위에 두지 않거나 스크림(`bg-scrim`) 위에 둔다. 더 밝은 토큰(`--color-primary`, `--color-info`)은 더 선명하지만
두 테마 모두에서 본문을 올릴 수는 없다. 글자가 없는 패널에 쓴다(`Vivid` 스토리).

## 예산

generator, 티어 T1, 전체 해상도 패스 하나. SwiftShader 1280×720 실측: 기본 점 4개에서 기준 패스의 약 4.5배,
8개에서 약 7배(T1 상한 12배). 이 기계의 GPU에서 `pottery verify`는 T1로 측정했다. `time`을 읽으므로
30fps로 돈다(포인터·스크롤 바인딩이 살아 있으면 60). `firstFrameOffset`이 4초라 frame 0부터 자리 잡은 필드가
보이고, 정지 프레임은 1.2초다.

## 바인딩

- `swirl` ← `pointer`(`axis: "x"`): 포인터가 히어로를 가로지르면 필드가 돈다. 쉴 때는 `to[0]`.
- `swirl` / `distortion` ← `scroll`: 구획이 뷰포트를 지나는 동안 필드가 감겨 든다.
- `distortion` ← `intro`: 처음에는 둥글고 잔잔하다가 캔버스가 처음 보일 때 휜다.

## 라이트 테마

불투명한 필드라 잉크 모드가 필요 없다. 토큰 색 자체가 테마에 따라 바뀐다.

## 접근성

`<EffectCanvas label>`을 주지 않으면 캔버스는 장식(`aria-hidden`)이다. 동작 줄이기에서는 정지 프레임을
보인다. 5초 넘게 스스로 움직이므로 일시정지 컨트롤이 나타난다. 위에 놓인 글자는 `pottery verify`가 정지
프레임마다 검사한다(`text-over-effect`). 기본 팔레트는 라이트, 다크, 동작 줄이기, 360px에서 통과했다.

## 쓰는 곳

- 히어로나 구획 제목 뒤, `text-fg` 글과 함께.
- `grain` 아래에 두어 인쇄 질감을 내거나, `cursor-light` 아래에 두어 포인터가 빛을 옮기게 한다.

## 쓰지 않을 때

- 빽빽한 본문, 폼, 표 뒤. 대비가 충분해도 움직이는 필드는 읽기를 방해한다.
- 채도 높은 보색(빨강과 초록)끼리. 역거리 가중은 모든 색을 제 세기로 보여 주므로 요란한 짝은 테스트
  패턴처럼 보인다.
- 앱 화면(목록, 설정, 대시보드). Drift가 마케팅 화면 밖의 효과를 잡는다.
- 움직이지 않는 두 색 그라디언트. CSS로 공짜다.

## 출처

역거리 가중은 D. Shepard, "A two-dimensional interpolation function for irregularly-spaced data"(1968),
OKLab은 B. Ottosson(2020)을 따랐다. 구조(1/d^3.5 가중, 가운데 가중 사인 워프 두 번, 반경 비례 스월)는 Paper
Shaders의 mesh-gradient(Apache-2.0)를 따랐고 소스에 밝혔다. 코드는 Pottery를 위해 새로 썼다.

- Donald Shepard, "A two-dimensional interpolation function for irregularly-spaced data", ACM 1968: https://doi.org/10.1145/800186.810616
- Björn Ottosson, "A perceptual color space for image processing"(OKLab, 2020): https://bottosson.github.io/posts/oklab/
- Paper Shaders, `mesh-gradient`(Apache-2.0. 구조를 따랐고 코드는 옮기지 않았다): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/mesh-gradient.ts
- Chris Wellons, "Prospecting for Hash Functions"(2018): 점의 위치를 정하는 CPU 쪽 정수 해시의 마무리 단계다. 퍼블릭 도메인이고, 입력을 섞는 상수는 xxHash의 32비트 소수다: https://nullprogram.com/blog/2018/07/31/
