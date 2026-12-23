# 플로 필드

물속의 잉크나 마블링 종이처럼 흐르고 말려 드는 색의 주름. 워프 한 단은 부드러운 마블링, 두 단은 깊게 접힌
모양을 낸다.

## 그리는 것

도메인 워프. fbm을 다른 fbm이 민 점에서 읽거나(`noise.warp1`), 두 번 민 점에서 읽는다(`noise.warp2`). fbm마다
4옥타브다. 워프된 값이 OKLab의 `colors` 램프를 지나고, 워프 벡터 자체가 주름을 칠한다. 많이 밀린 곳은 마지막
색으로, 주름이 꺾이는 곳은 두 번째 색으로 끌어당겨 잉크가 옅어지고 모이는 모습을 낸다. 주름을 따라 밝기가 살짝
반짝인다. 필드는 시간에 따라 천천히 흐른다.

분해: 생성기 하나. 기법: 도메인 워프.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `colors` | 토큰 변수 2–8개 | `--color-decor-1-soft`, `--color-surface`, `--color-decor-1`, `--color-decor-2` | — | 램프. 두 번째 색이 꺾임을 따라가고 마지막 색이 가장 센 주름을 채운다 |
| `scale` | 0.5–4 | 1.6 | — | 주름 크기. 클수록 잘다 |
| `warp` | 0–3 | 1.4 | `scroll`, `intro`, `pointer` | 필드를 미는 거리. 2를 넘으면 주름이 매듭처럼 조인다 |
| `levels` | 1–2 | 2 | — | 워프 단 수. 컴파일 타임 값이라 바꾸면 다시 컴파일한다 |
| `speed` | 0–2 | 0.4 | — | 흐르는 속도 |

기본 팔레트는 장식 토큰 사이에 페이지 바탕색을 넣어 두 테마 모두에서 주름의 밝고 어두운 부분이 뚜렷하다.
본문 글자 `text-fg`는 어느 주름 위에서도 읽힌다(단계마다 7:1 이상). `text-fg-subtle`은 가장 센 주름에서 약
3.5:1이라 부족하다. 보조 글자는 필드 밖에 두거나 `-soft` 토큰을 넘긴다. `--color-primary` 주름은 더
선명하지만 다크 테마에서 본문 대비를 통과하지 못한다(3.6:1). 색 자체가 글자색과 너무 가까워서 어떤 토큰으로도
바뀌지 않는다. 글을 스크림(`bg-scrim`, `VividHero` 스토리) 위에 두거나, 위에 글이 없을 때 쓴다(`DeepInk` 스토리).

## 예산

generator, 티어 **T2**. 전체 해상도에서 워프 한 단은 기준의 약 30배, 두 단은 약 47배라(`std/costs.ts`) T1의
24배를 넘고, 컴파일러도 T2가 아닌 곳의 `noise.warp1`과 `noise.warp2`에 경고한다. 필드는 자기 패스에서 절반 해상도로
그리고 확대한다. 패스 2개. SwiftShader 1280×720 실측(필드와 합성 합): 두 단에서 기준의 약 15–19배, 한 단에서
약 10–12배(이 척도의 T2 상한 96배). 이 기계의 GPU에서 `pottery verify`는 선언한 T2보다 낮은 T1로 측정했다. 정지 프레임은
1.2초, `firstFrameOffset`은 6초다.

두 단 모두 T2 필드로 그린다. 전체 해상도 워프는 T1에 들지 않는다(이 효과의 4옥타브로는 한 단만 약 21배다).
페이지 예산은 따로 센다. `levels={1}`이면 필드와 합성을 합쳐도 T1의 24배 안이라 그 설정은 T1로 센다
(`budgetWhen`). 비용이 3이 아니라 1이고 뷰포트의 T2 자리를 쓰지 않으므로 `bloom` 아래에 둘 수 있다. 두 단이면
그 뷰포트의 하나뿐인 T2 레이어다. Drift는 `levels={1}`을 리터럴로 쓴 경우만 읽고, 계산한 값은 T2로 센다.

## 바인딩

- `warp` ← `scroll`: 구획이 지나가는 동안 주름이 조인다(`ScrollBound` 스토리).
- `warp` ← `intro`: 잔잔한 마블링이 캔버스가 처음 보일 때 매듭처럼 엉킨다.
- `warp` ← `pointer`: 히어로 한쪽으로 갈수록 주름이 조인다.

## 라이트 테마

불투명한 필드라 토큰 색이 테마를 따라 바뀐다.

## 접근성

`<EffectCanvas label>`을 주지 않으면 장식(`aria-hidden`)이다. 동작 줄이기에서는 정지 프레임을 보인다. 히어로
스토리(글이 필드 가운데)는 기본 팔레트로 라이트, 다크, 동작 줄이기, 360px에서 `text-over-effect`를 통과했다.

## 쓰는 곳

- 히어로나 화면 폭 전체의 구획 배경. 그 뷰포트에서 혼자 쓴다.
- 위에 `grain`을 얹어(전체 해상도라 선명하다) 인쇄된 마블링 종이처럼.

## 쓰지 않을 때

- 두 단으로 쓰면서 같은 뷰포트에 다른 T2 레이어(`plasma-volume`, `bloom`)가 있을 때. 페이지 예산은 하나만
  허용한다.
- 저사양 휴대폰에서도 첫 화면이 잘 돌아야 하는 페이지. 가장 비싼 종류의 필드다. `mesh-gradient`를 고려한다.
- 필드 안에 고운 디테일을 기대할 때. 절반 해상도로 그려 확대한다.
- 램프 뒤쪽에 센 색이 있는 팔레트로 본문 뒤에 둘 때.

## 출처

도메인 워프는 Inigo Quilez, "Domain Warping"(iquilezles.org/articles/warp)을 표준 조각
`noise.warp1`/`noise.warp2`로 따랐고, OKLab은 B. Ottosson(2020)을 따랐다. 워프 벡터로 칠하는 방법도 같은 글의
생각을 따랐다. 코드는 Pottery를 위해 새로 썼다.

- Inigo Quilez, "Domain Warping": https://iquilezles.org/articles/warp/
- Inigo Quilez, "fBM": https://iquilezles.org/articles/fbm/
- Björn Ottosson, "A perceptual color space for image processing"(OKLab, 2020): https://bottosson.github.io/posts/oklab/
