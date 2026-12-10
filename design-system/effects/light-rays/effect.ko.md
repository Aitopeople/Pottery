# 빛줄기

광원에서 부채꼴로 퍼지는 빛줄기. 고르지 않게 천천히 바뀌고, 먼지가 빛을 따라 바깥으로 흘러가는 듯하며, 빛이
시작하는 곳에 글로가 있다. "신의 빛줄기" 히어로다. 라이트 테마에서는 잉크가 된다.

## 그리는 것

광원 둘레에서 simplex 노이즈를 각도가 아니라 방향 벡터 위에서 읽는다(그래서 각도가 한 바퀴 도는 곳에 이음매가
없다). 이것을 날카롭게 하고 더 고운 두 번째 노이즈를 곱해 고르지 않은 빛줄기를 만든다. 각도 노이즈로 흩뜨려 고리가
생기지 않게 한 반경 방향 사인이 바깥으로 맥동해 빛이 광원에서 쏟아져 나가는 듯하다. 빛줄기는 거리에 따라 약해지고, 광원에서 캔버스 가운데로
향하는 축 둘레의 부채꼴(`spread`)로 가려진다. 광원에는 글로가 있다. 색은 부채꼴을 가로질러 `colors`를 따라
바뀌고, 빛이 쌓이는 곳에서 흰색으로 간다. 다크 테마에서는 빛을 톤맵(`tanh`)하고 `bloom`이 알파 합성에서 더하는
빛 쪽으로 옮긴다.

분해: 생성기 하나. 기법: 극좌표 노이즈, 반경 방향 흐름, 중앙 글로.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `colors` | 토큰 변수 1–4개 | `--color-graphic-2`, `--color-graphic-1` | — | 부채꼴을 가로지르는 색조 |
| `origin` | 축마다 −0.5–1.5(캔버스 uv, y 위쪽) | `[0.5, 1.1]` | `pointer`, `scroll`, `intro` | 광원. 1보다 크면 위 가장자리 너머 |
| `spread` | 0–1 | 0.45 | `scroll`, `intro` | 부채꼴 폭. 0은 좁은 빛기둥, 1은 한 바퀴 전체 |
| `intensity` | 0–2 | 1 | `scroll`, `intro`, `pointer` | 빛의 양 |
| `bloom` | 0–1 | 0.5 | — | 0은 물감처럼 덮고, 1은 빛처럼 더한다(잉크에서는 덜 덮는다) |
| `density` | 0–1 | 0.5 | — | 빛줄기 수. 적고 넓은 것에서 많고 가는 것까지 |
| `follow` | 0–1 | 0.3 | — | 정밀 포인터 쪽으로 광원이 옆으로 기우는 정도 |
| `speed` | 0–2 | 0.5 | — | 빛줄기가 바뀌고 빛이 흐르는 속도 |

## 예산

generator, 티어 T1, 전체 해상도 패스 하나. SwiftShader 1280×720 실측: 기준의 약 11–14배(T1 상한 16배). 이
기계의 GPU에서 `pottery verify`는 T1로 측정했다. 30fps로 돌고, 포인터·스크롤 바인딩이 살아 있거나 정밀
포인터가 페이지 위에 있으면 60fps다(`follow` 때문에 `c.pointer`를 읽는다). 정지 프레임은 1.2초,
`firstFrameOffset`은 3초다.

## 바인딩

- `intensity` ← `scroll`: 구획이 스크롤되어 자리를 잡는 동안 빛이 커진다(`ScrollBound` 스토리).
- `intensity` / `spread` ← `intro`: 캔버스가 처음 보일 때 빛기둥이 열린다.
- `origin` ← `pointer`(`axis: "xy"`): 광원이 포인터에 놓인다. 포인터 바인딩은 두 축 모두 `to[0]`에서 쉬므로
  포인터가 없으면(터치, 동작 줄이기, 정지 프레임) 광원이 `(to[0], to[0])`에 있다. `to: [0, 1]`이면 모서리다.
  위쪽에서 쉬다가 포인터 쪽으로 기울기만 하는 광원은 `follow`를 쓴다.

## 라이트 테마

`themes: { light: "ink" }`. 흰 페이지에서는 빛줄기를 잉크로 그린다. 같은 색조를 더 어둡고 진하게 하고, 빛의 양을
알파(최대 75%)로 삼아 푸른 안개 너머로 보이는 빛줄기처럼 보인다. `bloom`이 덮는 정도를 낮춘다. 다크 테마에서는
빛이다.

## 접근성

`<EffectCanvas label>`을 주지 않으면 장식(`aria-hidden`)이다. 동작 줄이기에서는 정지 프레임을 보이고 광원이
`origin`에 머문다. 빛줄기는 거리에 따라 약해지므로 광원에서 떨어진 글은 페이지 배경 위에 놓인다. 히어로
스토리(광원은 위 가장자리 너머, 글은 아래)는 라이트, 다크, 동작 줄이기, 360px에서 `text-over-effect`를
통과했다.

## 쓰는 곳

- 광원을 위 가장자리 바로 너머에 두고 글을 아래에 둔 어두운 히어로.
- `mesh-gradient`나 `aurora` 위에 `blend="screen"`으로, 그 위에 `grain`.
- `origin`을 가운데, `spread`를 1로 두어 출시 순간 뒤의 폭발.

## 쓰지 않을 때

- 광원 근처에 글을 놓을 때. 그곳의 글로가 캔버스에서 가장 밝다.
- 다크 테마의 밝은 구획 뒤. 빛은 아래가 어두운 페이지라고 가정한다.
- 대부분 터치로 쓰는 페이지에서 포인터에 묶을 때. 광원이 쉬는 값에 머문다.
- 앱 화면.

## 출처

simplex 노이즈는 S. Gustavson, "Simplex noise demystified"(2005), 그리고 tanh 톤맵을 따랐다. 구조(각도
노이즈 × 반경을 따라 맥동하는 빛, 광원의 글로, 알파 합성과 더하는 빛을 섞는 bloom)는 Paper Shaders의
god-rays(Apache-2.0)를 따랐고 소스에 밝혔다. 코드는 Pottery를 위해 새로 썼다.

- Stefan Gustavson, "Simplex noise demystified"(2005): https://github.com/stegu/perlin-noise/blob/master/simplexnoise.pdf
- Paper Shaders, `god-rays`(Apache-2.0. 구조를 따랐고 코드는 옮기지 않았다): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/god-rays.ts
- Björn Ottosson, "A perceptual color space for image processing"(OKLab, 2020): https://bottosson.github.io/posts/oklab/
