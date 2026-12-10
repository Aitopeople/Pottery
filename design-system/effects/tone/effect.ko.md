# 톤

사진 편집기의 기본 패널처럼 아래 레이어를 고친다. 노출, 대비, 채도, 그리고 흰색을 넘도록 더해진 빛을 위한
톤맵(선택). 쌓은 레이어를 한 분위기로 그레이딩하거나, `bloom`이나 더하기 레이어를 범위 안으로 되돌릴 때 쓴다.

## 아래에 하는 일

아래의 곧은 색에 이 순서로 적용한다.

1. **노출**: 선형 빛에 `2^exposure`를 곱한다. +1은 한 스톱, 빛 두 배다.
2. **톤맵**(`tonemap`, 선택): 1을 넘는 빛을 자르지 않고 곡선으로 0–1에 넣는다. `reinhard`가 가장 부드럽고,
   `tanh`는 중간톤 대비를 더 지키고, `aces`는 필름 같다(`finish.tonemap`).
3. **대비**: OKLab 밝기를 0.6(sRGB 중간 회색의 밝기)을 중심으로 늘린다. 중간톤은 그대로, 어두운 곳과 밝은
   곳이 벌어진다.
4. **채도**: OKLab 채도(`a`, `b`)를 곱한다. 0이면 지각 밝기만 남고, 2면 채도가 두 배다.

OKLab에서 하므로 색상이 제자리에 있다. 아래의 커버리지는 둔다. 아래가 비어 있으면 아무것도 그리지 않는다.
기본값(0, 1, 1, `none`)에서는 아무것도 바꾸지 않는다.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `exposure` | −3–3(스톱) | 0 | — | 카메라 스톱 단위로 밝게 또는 어둡게 |
| `contrast` | 0–2 | 1 | — | 0은 평평한 중간 회색, 1은 그대로, 2는 강한 대비 |
| `saturation` | 0–2 | 1 | — | 0은 회색, 1은 그대로, 2는 채도 두 배(sRGB 색역을 벗어나면 잘린다) |
| `tonemap` | `none`, `reinhard`, `tanh`, `aces` | `none` | — | 1을 넘는 빛의 곡선. 컴파일 시점 값이라 바꾸면 다시 컴파일한다 |

## 예산

pointwise, 티어 T0. 혼자서는 한 번 그린다. 픽셀마다 OKLab 변환 둘, 톤 곡선 많아야 하나다(`std/costs.ts` 기준
`color.oklab` 1.9배, `finish.tonemap` 1.1배). 아래 레이어의 셰이더에 접혀 들어가며 자기 패스가 없다. SwiftShader
1280×720에서, 혼자 기준선의 2.6–3.2배인 시험 필드 위에 얹어 잰 값은 3.5–4.7배, `aces`면 4.7–6.0배다(두 번 쟀고,
기준선처럼 프레임마다 읽어 냈다).

## 접근성

장식이다. `label`이 없으면 캔버스는 `aria-hidden`이다. 움직이지 않는다. 글자 뒤에서 노출이나 대비를 올리면
글자가 대비 기준 아래로 내려갈 수 있다. `pottery verify`가 잰다(`text-over-effect`).

## 쓰는 곳

- 쌓은 레이어 맨 위에 한 번, 아래 전체를 함께 그레이딩할 때.
- `bloom`이나 `add`로 섞은 레이어 바로 위에 `tonemap`과 함께. 밝게 겹친 곳이 평평한 흰색으로 잘리지 않고
  부드럽게 넘어간다(계획서의 "실크·크롬" 룩이 `silk` + `bloom` + `tone`이다).

## 쓰지 않을 때

- 쌓은 레이어 안에서 레이어마다 한 번씩. 맨 위에서 한 번 그레이딩해야 보정끼리 싸우지 않는다.
- 틀린 토큰 색을 고치려고. 토큰을 고친다.
- 흰색을 넘지 않는 스택에 톤맵을 걸 때. 곡선이 어둡게만 만든다.

## 출처

Pottery를 위해 새로 썼다. 선형 빛에서 2의 거듭제곱인 노출(사진의 스톱), Björn Ottosson, "A perceptual color
space for image processing"(2020)의 OKLab 위에서 대비와 채도, 톤 곡선은 표준 청크의 것이다(ACES 근사는
Krzysztof Narkowicz, 2016).

- Björn Ottosson, "A perceptual color space for image processing"(OKLab, 2020): https://bottosson.github.io/posts/oklab/
- Krzysztof Narkowicz, "ACES Filmic Tone Mapping Curve"(2016): https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/
