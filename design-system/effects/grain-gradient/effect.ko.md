# 그레인 그라디언트

부드러운 도형에서 잘라 낸 토큰 색의 평평한 띠. 띠 경계마다 고운 그레인이 흩어져 실크스크린 포스터나
리소그래프처럼 보인다. 매끈한 그라디언트보다 대담하고 편집 디자인에 가깝다.

## 그리는 것

0에서 1까지의 도형 필드를 만든다. 굽이치는 `wave`(첫 색이 위, 마지막 색이 아래), 가운데 아래에서 퍼지는
`ripple`, 숨 쉬듯 부푸는 `blob`, 둘레를 도는 빛이 비추는 `sphere` 중 하나다. 3옥타브 fbm이 필드와 경계를
밀어서 어떤 띠도 깨끗한 곡선이 되지 않는다. CSS 픽셀 하나 크기로 고정된 그레인(PCG 해시)을 필드에 더한 뒤
`steps`개의 띠로 자르므로, 그레인은 픽셀을 다음 띠로 넘길 때만, 즉 경계에서만 보인다. 띠의 색은 OKLab에서
`colors`를 지나는 램프에서 가져온다. 띠 경계는 `fwidth`로 안티에일리어싱하고 `softness`만큼 넓힌다.

분해: 생성기 하나. 기법: 도형 필드, fbm 흔들기, 계단 램프, 양자화 전에 넣는 노이즈.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `shape` | `wave`, `ripple`, `blob`, `sphere` | `wave` | — | 필드. 컴파일 타임 값이라 바꾸면 다시 컴파일한다 |
| `colors` | 토큰 변수 2–8개 | `--color-surface`, `--color-decor-1-soft`, `--color-decor-2`, `--color-primary` | — | 램프. 필드가 0인 곳이 첫 색 |
| `steps` | 2–16 | 7 | — | 램프 전체에 걸친 띠 수 |
| `softness` | 0–1 | 0.3 | — | 0은 선명한(안티에일리어싱된) 경계, 1은 띠를 매끈한 그라디언트로 섞는다 |
| `grain` | 0–1 | 0.5 | `scroll`, `intro` | 그레인이 띠 경계를 얼마나 넘어 퍼지는지 |
| `speed` | 0–2 | 0.5 | — | 도형이 움직이는 속도. 그레인은 움직이지 않는다 |

기본 `wave`에서는 페이지 표면색과 옅은 장식 색이 위쪽, 히어로 글이 놓이는 곳에 있고(본문과 보조 글이 모두 읽힌다),
그 아래로 장식 색 띠가 이어지며(본문만), 가장 센 색이 아래를 지평선처럼 굽이친다. 글은 램프 앞쪽 색 위에 둔다.

## 예산

generator, 티어 T1, 전체 해상도 패스 하나(그레인의 경계가 또렷해야 해서 작게 그리지 않고, 캔버스를 화면 해상도로 그린다: `edges`).
SwiftShader 1280×720 실측: 기준의 약 13–14배(이 척도의 T1 상한 24배). 이 기계의 GPU에서 `pottery verify`는 T1로
측정했다. 움직이는 동안 30fps. 정지 프레임은 1.2초, `firstFrameOffset`은 2.5초다.

## 바인딩

- `grain` ← `scroll`: 구획이 지나가는 동안 인쇄 질감이 짙어진다.
- `grain` ← `intro`: 매끈하게 시작해 캔버스가 처음 보일 때 거칠어진다.

## 라이트 테마

불투명한 필드라 토큰 색이 테마를 따라 바뀐다. 기본 팔레트로 라이트 테마는 흰 하늘 아래 파란 띠, 다크 테마는
검은 하늘 아래 빛나는 파란 지평선이다.

## 접근성

`<EffectCanvas label>`을 주지 않으면 장식(`aria-hidden`)이다. 동작 줄이기에서는 정지 프레임을 보인다. 그레인은
제자리에 고정되어 있어 캔버스가 움직여도 깜박이지 않는다. 히어로 스토리 배치(글이 위쪽 절반)로 라이트, 다크,
동작 줄이기, 360px에서 `text-over-effect`를 통과했다.

## 쓰는 곳

- 편집·캠페인 히어로, 구획 구분, 포스터 같은 표지.
- `steps`를 적게, `grain`을 많이 주면 실크스크린 느낌. 띠를 많이, `softness`를 1 가까이 주면 인쇄 질감이 얹힌
  그라디언트.

## 쓰지 않을 때

- 가장 센 띠 위에 글을 놓을 때. 램프 뒤쪽 색은 대개 본문을 올리기에 너무 세다.
- 작은 글자 뒤에서 `grain`을 1로 둘 때. 디더된 경계가 글자 윤곽을 읽기 어렵게 한다.
- 앱 화면이나 데이터 뒤. 분위기를 내는 것이지 바탕면이 아니다.
- 같은 캔버스에서 `grain` 효과와 함께. 이미 그레인이 있어서 둘이 겹치면 잡음으로 보인다.

## 출처

옥타브마다 회전하는 값 노이즈 fbm은 Inigo Quilez, "fBM"(iquilezles.org), PCG 해시는 Jarzynski, Olano(2020)를
따랐다. 구조(도형 필드, 경계의 fbm, 계단 램프 전의 그레인)는 Paper Shaders의 grain-gradient(Apache-2.0)를
따랐고 소스에 밝혔다. 도형과 코드는 Pottery를 위해 새로 썼다.

- Inigo Quilez, "fBM": https://iquilezles.org/articles/fbm/
- Mark Jarzynski, Marc Olano, "Hash Functions for GPU Rendering", JCGT 9(3), 2020: https://www.jcgt.org/published/0009/03/02/
- Paper Shaders, `grain-gradient`(Apache-2.0. 구조를 따랐고 코드는 옮기지 않았다): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/grain-gradient.ts
- Björn Ottosson, "A perceptual color space for image processing"(OKLab, 2020): https://bottosson.github.io/posts/oklab/
