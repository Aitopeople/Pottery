# 오로라

구획 위쪽을 가로질러 드리워 흔들리는 빛의 커튼. 밝게 접힌 밑단, 고운 세로 빛살, 위로 사라지는 몸통이 군데군데
타오른다. 다크 테마에서는 빛나고, 라이트 테마에서는 잉크로 바뀐다.

## 그리는 것

커튼 세 장을 뒤에서 앞으로 그린다. 각 커튼은 밑단에 매달리는데, 밑단이 저주파 simplex 흐름, 커튼마다의 느린
사인, 커튼마다 다른 기울기를 따라 휘어진다. 커튼의 x도 같은 simplex로 흔든다. 밑단 바로 위의 밝은 띠가 몸통으로
이어지고, 몸통은 `height`까지 뻗었다가 smootherstep으로 사라진다. 세로로 늘인 simplex 필드 하나를 커튼들이 함께
써서 고르지 않은 빛살을 만들고, 그 위에 커튼마다의 고운 사인을 얹는다. 더 느린 사인이 밝은 구간과 어두운 구간을 만든다. 색상은 OKLab의 `colors` 램프를 따라 커튼을 따라
바뀌고 위로 갈수록 마지막 색에 가까워진다. 커튼들의 램프 위치를 덮임으로 평균해 픽셀마다 색을 한 번만 변환한다.

분해: 생성기 하나. 기법: 사인 커튼(`pattern.ribbon`의 커튼을 부드러움을 따로 둘 수 있게 안에 직접 씀),
simplex 흔들기, OKLab 램프, screen처럼 합친 빛.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `colors` | 토큰 변수 2–8개 | `--color-graphic-3`, `--color-graphic-2`, `--color-graphic-1` | — | 램프. 첫 색이 밑단, 마지막 색이 위 |
| `amplitude` | 0–1 | 0.5 | `pointer`, `scroll`, `intro` | 밑단이 접히고 커튼이 흔들리는 폭 |
| `softness` | 0–1 | 0.35 | — | 밑단 아래 가장자리의 부드러움. 0은 날카로운 코로나 경계, 1은 안개 |
| `height` | 0.1–1 | 0.6 | `scroll`, `intro` | 커튼이 밑단 위로 뻗는 높이 |
| `reach` | 0–1 | 0.5 | — | 정밀 포인터가 근처 밑단을 들어 올리는 정도 |
| `speed` | 0–2 | 0.5 | — | 모든 것이 흐르는 속도 |

기본 색은 테마에 따라 바뀌지 않는 graphic 토큰이다. 초록에서 하늘색, 파랑으로 간다. 계획서는 밑단의 부드러움을
`blend`라고 불렀지만 모든 레이어에 이미 `blend` prop(블렌드 모드)이 있어서 여기서는 `softness`다.

## 예산

generator, 티어 T1, 전체 해상도 패스 하나. SwiftShader 1280×720 실측: 기준의 약 15배(T1 상한 16배. 실행마다
13–17배라 상한에 가깝다). 밑단이 닿을 수 있는 가장 낮은 곳보다 아래 픽셀은 노이즈 전에 돌아가므로 히어로의 빈
아래쪽은 거의 비용이 없다. 이 기계의 GPU에서 `pottery verify`는 T1로 측정했다. `time`과 포인터를 읽으므로
30fps로 돌고, 정밀 포인터가 페이지 위에 있으면 60fps다. 정지 프레임은 1.2초, `firstFrameOffset`은 3초다.

## 바인딩

- `height` ← `intro`: 캔버스가 처음 보일 때 커튼이 솟는다(`RiseOnIntro` 스토리).
- `amplitude` ← `scroll`: 구획이 지나가는 동안 더 크게 흔들린다.
- `amplitude` ← `pointer`: 포인터가 가로지르면 접힌다. `reach`는 바인딩 없이도 정밀 포인터 아래 밑단을 들어
  올린다. 동작 줄이기와 터치에서는 들어 올리지 않는다.

## 라이트 테마

`themes: { light: "ink" }`. 흰 페이지에 빛을 더하면 사라지므로, 라이트 테마(`c.dark` 0)에서는 커튼을 잉크로
그린다. 같은 색을 조금 어둡고 진하게 하고, 덮임을 알파(최대 62%)로 삼아 페이지 위에 겹친다. 다크 테마에서는 색을
1 너머로 밀어 톤맵(`tanh`)하고, 알파를 빛보다 낮게 두어 페이지를 덮지 않고 더해지게 한다.

## 접근성

`<EffectCanvas label>`을 주지 않으면 장식(`aria-hidden`)이다. 동작 줄이기에서는 정지 프레임을 보이고 포인터가
밑단을 들어 올리지 않는다. 밑단 아래에는 아무것도 그리지 않으므로 그 아래 둔 글은 페이지 배경 위에 놓인다.
히어로 스토리는 라이트, 다크, 동작 줄이기, 360px에서 `text-over-effect`를 통과했다.

## 쓰는 곳

- 어두운 히어로나 출시 페이지의 위쪽, 글은 밑단 아래.
- 위에 `grain`을 얹어 필름 질감을, `vignette`로 모서리를 닫는다.

## 쓰지 않을 때

- 밑단 위에 글을 놓을 때. 다크 테마에서 밑단은 페이지에서 가장 밝은 곳이다.
- 다크 테마에서 밝은 구획(반전 패널) 위. 빛은 아래가 어두운 페이지라고 가정한다.
- 한 페이지에 두 번 이상. 오로라 둘은 하늘이 아니라 무늬로 읽힌다.
- 앱 화면. 계속 움직여 작업에서 눈을 뺏는다.

## 출처

simplex 노이즈는 K. Perlin(2001)과 S. Gustavson, "Simplex noise demystified"(2005)의 설명, OKLab은
B. Ottosson(2020), 그리고 tanh 톤맵을 따랐다. 기법(노이즈 밑단에 매달린 커튼, screen 합성, 세로 몸통)은
`docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` §6에 있는 기존 오로라 배경을 보고
이름 붙였고, 그 코드는 가져오지 않았다.

- Stefan Gustavson, "Simplex noise demystified"(2005): https://github.com/stegu/perlin-noise/blob/master/simplexnoise.pdf
- Björn Ottosson, "A perceptual color space for image processing"(OKLab, 2020): https://bottosson.github.io/posts/oklab/
