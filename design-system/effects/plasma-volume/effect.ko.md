# 플라즈마 볼륨

깊이 속으로 비틀리며 멀어지는 빛나는 플라즈마 막. 원자로나 성운 안을 들여다보는 듯하다. 카탈로그에서 가장
힘이 넘치는 생성기다. 다크 테마에서는 빛나고, 라이트 테마에서는 잉크로 그린다.

## 그리는 것

픽셀마다 광선 하나가 자이로이드 sin(x)·cos(y) + sin(y)·cos(z) + sin(z)·cos(x) 속을 최대 40스텝 걷는다.
자이로이드는 보는 사람 쪽으로 흘러온다. 자이로이드가 0에 가까운 곳은 얇은 막이 된다. 스텝마다 가장 가까운 막까지의
거리만큼만 나아가므로(막 근처에서는 짧게, 막 사이에서는 길게) 얇은 막을 건너뛰지 않는다. 스텝마다 막의 글로(필드
값의 로렌츠 함수를 제곱한 것)를 더하는데, 광선을 따라 부드러운 관으로 가중하고 깊이에 따라 약하게 한다. 깊이에
따라 광선의 좌표계를 돌려 볼륨을 비튼다(스텝마다 2차 근사 회전, 루프 안에 삼각함수가 없다). 색은 스텝이 막의
어느 쪽에 있는지에 따라 첫 두 `colors`를 섞고, 깊어질수록 세 번째 색으로 간다. 합은 `tanh`로 톤맵하고 `center`
둘레의 부드러운 구로 모아, 캔버스 가장자리에 닿기 한참 전에 사라진다. 광선마다 시작 깊이를 interleaved gradient
noise로 흔들어 스텝이 띠로 보이지 않게 한다.

분해: 생성기 하나. 기법: 거리에 맞춘 스텝의 볼륨 누적, 자이로이드 필드, tanh 톤맵.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `colors` | 토큰 변수 1–3개 | `--color-graphic-1`, `--color-graphic-2`, `--color-graphic-3` | — | 막의 두 면과 깊은 곳의 색 |
| `density` | 0–1 | 0.5 | `scroll`, `intro` | 막의 두께와 밝기. 가는 필라멘트에서 빽빽한 빛까지 |
| `twist` | −1–1 | 0.4 | `pointer`, `scroll` | 깊이에 따라 볼륨이 꼬이는 정도. 음수면 반대로 돈다 |
| `center` | 축마다 −0.5–1.5(캔버스 uv, y 위쪽) | `[0.5, 0.7]` | — | 구가 놓이는 곳. 기본은 가운데보다 위라서 아래에 글이 들어간다 |
| `speed` | 0–2 | 0.5 | — | 막이 보는 사람 쪽으로 흘러오는 속도 |

## 예산

generator, 티어 **T2**. 최대 40스텝의 마칭은 전체 해상도 패스에 너무 많아서(T1 루프 상한 24, T2는 64) 필드를 자기
패스에서 절반 해상도로 그리고 확대한다. 패스 2개. SwiftShader 1280×720 실측(필드와 합성 합): 기준의
약 15–16배(T2 상한 64배). 이 기계의 GPU에서 `pottery verify`는 선언한 T2보다 낮은 T1로 측정했다. 뷰포트
하나에 T2 레이어는 하나까지다. 정지 프레임은 1.2초, `firstFrameOffset`은 4초다.

## 바인딩

- `density` ← `scroll` 또는 `intro`: 구획이 지나가는 동안, 또는 처음 보일 때 볼륨이 짙어진다.
- `twist` ← `pointer`(`axis: "x"`): 포인터가 가로지르면 볼륨이 이쪽저쪽으로 감긴다. 포인터가 없으면 `to[0]`에서
  쉰다.
- `twist` ← `scroll`: 스크롤하는 동안 감겨 든다.

## 라이트 테마

`themes: { light: "ink" }`. 라이트 테마에서는 같은 빛을 잉크로 그린다. 빛 자신의 색조를 진하게 하고
1 − e^(−1.6·휘도)를 덮임(최대 80%)으로 삼아, 가장 빽빽한 막이 페이지 위의 짙고 선명한 획으로 읽힌다. 다크
테마에서는 빛이며, 알파를 빛보다 조금 낮게 두어 페이지에 더해진다.

## 접근성

`<EffectCanvas label>`을 주지 않으면 장식(`aria-hidden`)이다. 동작 줄이기에서는 정지 프레임을 보이고 포인터가
비틀지 않는다. 가장 밝은 곳은 `center` 둘레의 구다. 히어로 스토리는 글을 그 아래에 두었고 라이트, 다크,
동작 줄이기, 360px에서 `text-over-effect`를 통과했다.

## 쓰는 곳

- 속도, 성능, 인프라를 다루는 어두운 출시 히어로나 구획. 글은 볼륨 아래.
- 위에 `grain`. `bloom`을 얹으면 막이 타오르지만 두 번째 T2 필드이므로 화면에 다른 T2가 없을 때만.

## 쓰지 않을 때

- 구 위에 글을 놓을 때. 다크 테마에서 페이지에서 가장 밝다.
- 같은 뷰포트에 다른 T2 레이어가 있을 때.
- 차분하거나 믿음을 주어야 하는 분위기(금융, 의료, 법률). 에너지와 볼거리로 읽힌다.
- 앱 화면, 저사양 휴대폰의 첫 화면.

## 출처

자이로이드는 A. Schoen, "Infinite periodic minimal surfaces without self-intersections"(NASA, 1970), 거리에 맞춘
스텝의 방출 누적은 볼륨 렌더링과 스피어 트레이싱 문헌(J. Hart, "Sphere tracing", 1996), interleaved gradient
noise는 J. Jimenez(SIGGRAPH 2014), 그리고 tanh 톤맵을 따랐다. Pottery를 위해 새로 썼다. 기법(빛나는 막으로 된
비틀린 볼륨을 톤맵)은 `docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` §6에 있는 기존
플라즈마 배경을 보고 이름 붙였고, 그 코드는 가져오지 않았다.

- Alan Schoen, "Infinite periodic minimal surfaces without self-intersections", NASA TN D-5541, 1970: https://ntrs.nasa.gov/citations/19700020472
- John Hart, "Sphere tracing: a geometric method for the antialiased ray tracing of implicit surfaces", The Visual Computer 1996: https://doi.org/10.1007/s003710050084
- Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014(인터리브드 그라디언트 노이즈): https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/
