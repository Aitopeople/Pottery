# 메타볼

말랑한 방울이 저마다의 길을 떠다니다 만나는 곳에서 서로 녹아들고, 다리처럼 늘어났다가 다시 갈라진다. 정밀 포인터도
방울 하나로 끼어든다.

## 그리는 것

최대 여덟 개의 공이 저마다의 느린 리사주 경로로 캔버스 가운데를 돈다. 경로는 시드와 시간으로 CPU에서 프레임마다
한 번 계산하고(`metaballPaths`), 공마다 크기는 `size`의 0.75–1.25배다. 공마다 필드에 커널 `(1 − d²/r²)³`을
더하고(`pattern.metaball`), 필드가 임곗값을 넘는 곳이 모양이다. 경계는 `sdf_aastep`으로 자른다. 그래서 어느
크기에서든 기기 픽셀 하나만큼 부드럽고, 두 공 사이의 평평한 필드에서도 외로운 공의 가장자리만큼 선명하다.

`gooeyness`는 임곗값을 0.15에서 0.6으로 올리고 그만큼 커널을 넓힌다(`r = size / √(1 − ∛T)`). 그래서 외로운 공은
크기를 지키고, 두 공은 더 먼 곳에서부터 서로에게 뻗는다. 색은 OKLab 램프다. 공 i는 i mod n번째 정지점을 받고, 공이
만나는 곳에서는 커널로 가중해 두 정지점 사이의 색이 된다. 두꺼운 가운데로 갈수록 명도를 조금 올려 방울이 부드러운
덩어리로 읽히게 한다.

분해: 생성기 하나. 기법: 메타볼 커널 합, `fwidth` 임계, CPU에서 계산한 위치, OKLab 램프.

## Props

| Prop | 범위 | 기본값 | 바인딩 | 하는 일 |
| --- | --- | --- | --- | --- |
| `colors` | 토큰 변수 1–8개 | `--color-primary`, `--color-info`, `--color-graphic-2` | — | 램프. 공이 차례로 정지점을 받고, 포인터 공은 마지막 색 |
| `count` | 1–8 | 6 | — | 공 개수. 개수를 넘는 공은 무게가 0이라 바꿔도 다시 컴파일하지 않는다 |
| `size` | 0.04–0.3 | 0.1 | `scroll`, `intro` | 외로운 공의 반지름(캔버스 짧은 변에 대한 비율) |
| `gooeyness` | 0–1 | 0.5 | `scroll`, `intro` | 공이 얼마나 떨어져서부터 녹아 붙는지. 0은 단단한 방울, 1은 긴 다리 |
| `reach` | 0–1 | 0.6 | — | 포인터 공의 크기(`size`에 대한 비율). 0이면 포인터를 넣지 않는다 |
| `speed` | 0–2 | 0.4 | — | 공이 떠다니는 속도 |

## 예산

generator, 티어 T1, 전체 해상도 패스 하나. SwiftShader 1280×720에서 공 여덟 개로 실측: 기준의 약 7배(T1 상한
16배). 공마다 색 배열을 읽고 `count`에서 루프를 빠져나가던 첫 판은 13–14배였다. 램프 위치를 평균하고 안 쓰는 공의
무게를 0으로 두어 절반으로 줄였다. 이 기계의 GPU에서 `pottery verify`는 T1로 측정했다. `time`과 포인터를 읽으므로
30fps로 돌고, 정밀 포인터가 페이지 위에 있으면 60fps다. 정지 프레임은 1.2초, `firstFrameOffset`은 5초다.

## 바인딩

- 포인터는 바인딩이 필요 없다. 정밀 포인터에서는 `Ctx.pointer`가 공 하나가 된다. 터치와 동작 줄이기에서는 없다.
- `size` ← `intro`: 캔버스가 처음 보일 때 방울이 작은 물방울에서 부푼다(`GrowOnIntro` 스토리).
- `gooeyness` ← `scroll`: 구획이 지나가는 동안 점점 끈적해진다(`ScrollBound` 스토리).

## 라이트 테마

두 테마에서 똑같이 그린다. 토큰 색의 불투명한 방울을 덮임을 알파로 삼아 페이지 위에 겹친다. 기본 색은 두 테마
모두에서 중간 톤이고, 어두운 페이지에서 더 도드라진다.

## 접근성

`<EffectCanvas label>`을 주지 않으면 장식(`aria-hidden`)이다. 동작 줄이기에서는 정지 프레임을 보이고 포인터가
끼어들지 않는다. 방울은 채도가 높고 불투명해서 글을 올리지 않는다. 히어로 스토리는 방울을 글 옆(휴대폰에서는 아래)의
자기 패널에 둔다. 라이트, 다크, 동작 줄이기, 360px에서 verify를 통과했다.

## 쓰는 곳

- 히어로 글 옆의 패널. 친근하고 만지고 싶은 제품.
- 기능 구획에서 합치고 나뉘는 것(팀, 요금제, 데이터)을 보여 주는 그림.
- `count` 2–3에 큰 `size`로, 느리고 차분한 배경 도형.

## 쓰지 않을 때

- 글 뒤. 방울이 불투명하고 진하며 어느 글줄 아래로든 움직인다.
- 진지하거나 빽빽한 제품(금융, 관리 도구, 의료 기록). 장난스러운 움직임이 어조를 깎는다.
- 한 페이지에 캔버스 여러 개. 움직임끼리 다툰다.
- 작은 캔버스에 색을 많이 쓸 때. 이음매가 탁해진다. 두세 색이 가장 잘 읽힌다.

## 출처

메타볼은 J. Blinn, "A generalization of algebraic surface drawing"(1982)을, 다항식 커널 `(1 − d²/r²)³`은
Wyvill, McPheeters, Wyvill, "Data structure for soft objects"(1986)를 따랐다. `fwidth`로 자르는 임계와 셰이더 밖에서
계산하는 위치는 `docs/research/몰입형 인터랙티브 조사 노트/webgl_effect_techniques.md` §1.3과 §5에 있는 메타볼
배경(Paper의 metaballs)을 보고 이름 붙였고, 그 코드는 가져오지 않았다. OKLab은 B. Ottosson(2020)을 따랐다.

- James Blinn, "A Generalization of Algebraic Surface Drawing", ACM TOG 1982: https://doi.org/10.1145/357306.357310
- Wyvill, McPheeters, Wyvill, "Data structure for soft objects", The Visual Computer 1986: https://doi.org/10.1007/BF01900346
- Björn Ottosson, "A perceptual color space for image processing"(OKLab, 2020): https://bottosson.github.io/posts/oklab/
- Chris Wellons, "Prospecting for Hash Functions"(2018): 공의 경로를 정하는 CPU 쪽 정수 해시의 마무리 단계다. 퍼블릭 도메인이고, 입력을 섞는 상수는 xxHash의 32비트 소수다: https://nullprogram.com/blog/2018/07/31/
