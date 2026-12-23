# 디더

아래 레이어를 토큰 색 몇 개와 픽셀 격자 위의 순서(Bayer) 디더 무늬로 다시 그린다. 1비트 프린터
같은 레트로 느낌을 브랜드 색으로.

## 아래에 하는 일

아래 곧은 색의 OKLab 밝기를 첫 색과 끝 색 자신의 밝기 사이에 놓고 `contrast`만큼 가운데를 중심으로 늘려 0–1의
`t`를 얻는다. 팔레트는 첫 색부터 끝 색까지의 램프로 읽는다. `t`는 이웃한 두 색 사이에 떨어지고, 픽셀이 속한
칸의 Bayer 문턱값(`finish.bayer`, 2×2, 4×4, 8×8)이 둘 중 하나를 고른다. 칸은 `pixel` CSS
픽셀을 렌더 픽셀의 정수로 맞춘 크기라, 어떤 화면에서든 무늬가 같은 크기로 보이고 칸이 모두 고르다. 아래의 커버리지는 둔다. 아래가
비어 있으면 아무것도 그리지 않는다.

색은 어두운 것부터 밝은 것 순서로(또는 밝기가 지나갈 순서로) 준다. `t`를 양 끝 색의 밝기 사이에서 재므로,
테마가 토큰을 뒤집으면 팔레트도 함께 뒤집힌다. 기본 팔레트는 밝은 테마에서 어두운 것부터, 어두운 테마에서
밝은 것부터이고, 두 테마 모두에서 그림의 밝은 곳과 어두운 곳이 그대로 남는다. 칸마다 한 색인 굵은 블록을
원하면 디더 칸의 배수 크기로 `pixelate`를 아래에 둔다.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `colors` | 토큰 2–8개 | 반전 면, primary, primary subtle | — | 팔레트, 어두운 것부터 밝은 것 |
| `matrix` | `"2"`, `"4"`, `"8"` | `"4"` | — | Bayer 행렬. 2는 거칠고 무늬가 보이며, 8은 단계가 가장 곱다 |
| `pixel` | 1–8(CSS px) | 2 | — | 무늬의 칸 크기 |
| `contrast` | 0.5–2 | 1 | — | 디더링 전에 밝기를 가운데 기준으로 늘린다. 처음과 끝 색이 많아진다 |

## 예산

pointwise, 티어 T1(계획서의 등급). 픽셀마다 OKLab 변환 하나, Bayer 문턱값(`finish.bayer`, `std/costs.ts` 기준
1.9배), 배열 읽기 하나다. 아래 레이어의 셰이더에 접혀 들어가며 자기 패스가 없다. 시간을 읽지 않으므로 정적인 필드
위에서는 한 번 그린다. SwiftShader 1280×720에서, 혼자 기준선의 2.6–3.2배인 시험 필드 위에 얹어 잰 값은 4×4 행렬로
6.1–7.1배, 8×8로 6.6–6.7배다(두 번 쟀고, 기준선처럼 프레임마다 읽어 냈다).

## 접근성

장식이다. `label`이 없으면 캔버스는 `aria-hidden`이다. 스스로 움직이지는 않지만, 아래 필드가 움직이면 디더한
면이 반짝인다. 무늬는 그대로인데 그 아래 색이 바뀌기 때문이다. 아래 필드는 느리게 두고, 글자는 무늬 밖(자기
면 위)에 둔다. `pottery verify`가 잰다.

## 쓰는 곳

- 느린 제너레이터 위의 레트로 히어로. `flow-field` + 토큰 두 색 `dither`가 계획서의 "레트로 디더" 룩이다.
- 띠가 그라디언트로 읽혀야 할 때 `matrix="8"`과 네 색 이상.

## 쓰지 않을 때

- T2 필드 안. 필드가 확대되면서 무늬가 뭉개진다.
- 밴딩을 감추려고. 런타임이 모든 출력에 이미 보이지 않는 디더를 넣는다. 이것은 보이는 스타일이다.
- 작은 본문 글자 뒤. 무늬가 글자 모양과 싸운다.

## 출처

순서 디더링(Bryce Bayer, "An optimum method for two-level rendition of continuous-tone pictures", 1973)을
표준 `finish.bayer` 청크로 쓰고 팔레트를 램프로 걷게 해 Pottery를 위해 새로 썼다.

- Bryce Bayer, "An optimum method for two-level rendition of continuous-tone pictures", IEEE ICC 1973(요약): https://en.wikipedia.org/wiki/Ordered_dithering
- Björn Ottosson, "A perceptual color space for image processing"(OKLab, 2020): https://bottosson.github.io/posts/oklab/
