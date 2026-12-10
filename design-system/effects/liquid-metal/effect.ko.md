# 리퀴드 메탈

도형 위를 흐르며 윤곽을 따라 휘는 크롬 띠다. 스튜디오 조명을 받은 광택 금속처럼 보인다. `shape`로 shape
레이어를 읽는다. 로고(`svg-mask`), 제목(`text-mask`), 기본 도형.

## 그리는 것

도형 안에서 줄무늬 위상을 네 가지로 만든다. `angle` 방향의 캔버스 위치 × `repetition`(평행한 띠), 도형의 엣지
그라디언트 × `bend`(둥근 면처럼 윤곽을 따라 휘는 띠), 심플렉스 노이즈 워프 × `distortion`(액체의 일렁임), 시간 ×
`speed`(흐름). 이 위상으로 반복하는 토큰 색 램프를 OKLab에서 읽는다. 빨강과 파랑은 초록보다 `shift`만큼 앞서고
뒤져서 읽으므로 띠 경계에 반사면 같은 색 번짐이 생긴다. 색은 도형 가운데로 갈수록 밝고 가장자리는 어둡다.

엣지 그라디언트는 도형에서 온다. `text-mask`와 `svg-mask`는 매끄러운 그라디언트를 만든다(푸아송 풀이). 기본
도형에는 없으므로 거리에서 `bevel` px 폭의 둥근 경사를 만든다.

분해: 도형을 읽는 생성기, T2 필드. 기법: 푸아송 엣지 그라디언트, 정지점 램프, 심플렉스 노이즈.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `shape` | shape 레이어의 id | — | — | 금속이 채우는 도형. 없으면 아무것도 그리지 않는다 |
| `stops` | 램프, 정지점 2개 이상 | fg, surface, fg-subtle, surface-subtle, fg | — | 띠 한 주기. 처음과 끝을 같은 색으로 두면 이음매 없이 반복된다 |
| `repetition` | 0.5–12 | 3 | — | 캔버스 높이에 들어가는 띠 주기 수 |
| `bend` | 0–4 | 1.6 | — | 띠가 윤곽을 따라 안쪽으로 휘는 정도 |
| `distortion` | 0–1.5 | 0.35 | `scroll`, `intro`, `pointer` | 노이즈가 띠를 일렁이게 하는 정도 |
| `shift` | 0–0.3 | 0.05 | — | 빨강·파랑 위상 차이. 띠 경계의 색 번짐 |
| `angle` | −180–180 | 70 | — | 띠의 방향(도) |
| `speed` | 0–2 | 0.25 | — | 띠가 초당 흐르는 주기 수. 시계에 곱해지므로 값이 바뀌면 위상이 튄다. 그래서 바인딩하지 않는다 |
| `bevel` | 2–200 | 24 | — | 엣지 그라디언트가 없는 도형에서 거리로 만드는 경사 폭(CSS px) |

기본 램프는 `--color-fg`와 surface 토큰을 쓰므로 두 테마 모두에서 무채색 크롬이다. 라이트 테마에서는 밝은 면
위의 어두운 띠, 다크 테마에서는 밝은 띠다. 브랜드 램프(`BrandDisc` 스토리)를 주면 색이 든 금속이 된다.

## 예산

generator, 티어 T2. 반해상도로 자기 패스에 그리고 화면 패스로 업스케일한다(패스 2개). 같은 도형으로 레이어에
`mask`를 두면 화면 패스가 업스케일된 금속을 전체 해상도 경계로 자른다. 도형 안에서만 픽셀마다 심플렉스 노이즈
하나와 램프 읽기 세 번을 한다. `time`을 읽으므로 30fps로 돌고, 동작 줄이기에서는 정지 프레임(1.8초)을 보인다.
거버너가 켜진다.

## 접근성

텍스트나 로고는 `text-mask`나 `svg-mask`를 통해 DOM에 남는다. 흐름은 느리고 연속적이다. 5초가 지나면 일시정지
컨트롤이 나타난다.

## 쓰는 곳

- 히어로나 출시 페이지의 브랜드 마크, 한 단어짜리 디스플레이 제목.
- 기능 소개 구획의 동전, 배지, 알약(`bevel`을 준 `shape-circle`, `shape-capsule`).

## 쓰지 않을 때

- 작은 크기(약 64px 미만). 띠와 경사가 들어갈 자리가 없어 노이즈가 된다.
- 텍스트 위나 뒤. 금속 띠가 몇 픽셀마다 대비를 바꾼다.
- 한 뷰포트에 T2 레이어가 둘 이상일 때(예산은 하나). 리퀴드 메탈 로고 옆에 `fluted-glass`나 `trail`이 있으면
  예산을 넘는다.
- 본문이나 긴 제목. 거리장은 도형마다 하나이고, 채운 글자는 읽기 더 어렵다.

## 출처

매끄러운 엣지 그라디언트(푸아송 풀이)를 줄무늬 위상으로 읽고 색 채널을 어긋나게 하는 착상은 Paper Shaders의
liquid-metal(Apache-2.0)을 따랐다. 위상 항, 램프, OKLab, 경사 대체 같은 구조는 Pottery를 위해 새로 썼고 코드는
옮기지 않았다. 심플렉스 노이즈는 표준 조각 `noise.simplex2`에 쓴 Ken Perlin의 심플렉스 노이즈다.

- Paper Shaders, `liquid-metal`(Apache-2.0. 발상을 따랐고 코드는 옮기지 않았다): https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/liquid-metal.ts
- Stefan Gustavson, "Simplex noise demystified"(2005): https://github.com/stegu/perlin-noise/blob/master/simplexnoise.pdf
- Björn Ottosson, "A perceptual color space for image processing"(OKLab, 2020): https://bottosson.github.io/posts/oklab/
