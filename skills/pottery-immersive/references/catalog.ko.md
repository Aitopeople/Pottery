# 효과와 레시피 카탈로그

<!-- 효과마다의 `defineEffect`와 `registry-item.json`(`design-system/effects/*/`), 레시피마다의 `registry-item.json`(`design-system/recipes/*/`)에서 `node design-system/scripts/effects-catalog.mjs`로 생성했다. 직접 고치지 말고 효과나 레시피를 고친다. -->

Pottery 기본 디자인 시스템의 효과 39개와 레시피 21개다. 이 스킬과 함께 온 CLI 시점의 목록이므로, 프로젝트의 레지스트리는 다를 수 있다. `pottery find --kind effect`와 `pottery find --kind recipe`가 그 프로젝트에 있는 것을 보여 주고, 효과마다의 `effect.md`가 쓰지 않을 때를 말한다.

읽는 법:

- **종류**는 레이어가 무엇을 읽는지, 그래서 비용이 얼마인지를 말한다. `generator`, `shape`, `pointwise`, `warp`는 셰이더 하나로 접힌다. `gather`는 아래 레이어를 먼저 텍스처로 그리고(패스 하나 추가), `history`는 이전 프레임을 유지한다(패스 둘 추가).
- **등급**: T0은 움직이지 않고, T1은 전체 해상도 패스 하나, T2는 절반 해상도 필드, T3는 명시적 opt-in이다. 비용은 레이어마다 T1 = 1, T2 = 3, T3 = 5로 더한다(T0 = 0).
- 등급 옆의 "`levels={1}`일 때 T1" 같은 표시는 그 설정일 때 예산에서 낮은 등급으로 센다는 뜻이다(비용, 그리고 뷰포트당 T2 하나 규칙). 그릴 때는 여전히 원래 등급으로 그린다.
- **라이트 테마**: `ink`는 라이트 테마에서 어둠 위의 빛 대신 종이 위의 잉크로 그린다. `own`은 그 효과만의 다른 처리가 있다. `—`는 두 테마에서 같은 그림이라는 뜻이다. 토큰 색으로 면을 채우는 효과는 토큰을 따라 테마가 바뀌지만, 빛을 그리는 효과(글로우, 광선, 네온)는 두 테마 모두에서 어두운 면 위에 둔다.
- **패스**는 그 효과 하나만 캔버스에 있을 때의 수다. 쌓은 결과의 패스 수는 `data-passes`와 필름스트립이 말한다.
- prop은 `이름` 범위(기본값) 순으로 적는다. **바인딩**은 그 prop이 값 대신 받을 수 있는 바인딩이다(`time`, `pointer`, `scroll`, `intro`, `scroll-velocity`). 적혀 있지 않으면 값만 받는다.
- **컴파일 시점** prop은 셰이더 소스의 일부다. 바꾸면 다시 컴파일하므로 바인딩하거나 프레임마다 바꾸지 않는다.
- 색 prop은 토큰 변수(`--color-primary`)만 받는다.
- 레이어 컴포넌트는 이름의 PascalCase다. `mesh-gradient`는 `@/components/ui/effects/mesh-gradient`의 `<MeshGradient>`, 레시피는 `@/components/ui/recipes/<이름>`이다.
- 레시피의 **표면**은 `marketing`(랜딩, 제품 소개, 캠페인 페이지)이거나 `app`이다. **무게** `heavy`는 캔버스, 반복, 고정 장면 중 하나가 있다는 뜻이다. **반복**은 스스로 5초 넘게 움직인다는 뜻이고, **필요**의 `motion`은 Motion 라이브러리다.

## 효과

| 효과 | 종류 | 등급 | 패스 | 라이트 테마 | 분위기 | 그리는 것 |
| --- | --- | --- | ---: | --- | --- | --- |
| `aurora` | generator | T1 | 1 | `ink` | dreamy, night, calm, atmospheric | 구획 위쪽을 흔들리며 가로지르는 빛의 커튼 |
| `aurora-volume` | generator | T2 | 2 | `ink` | dramatic, night, dreamy, atmospheric | 밤하늘에 깊이 있게 겹쳐 서는 접힌 빛의 커튼 |
| `dot-field` | generator | T1 | 1 | — | technical, minimal, playful, precise | 포인터 주위로 비켜나는 점 격자 |
| `flow-field` | generator | T2; `levels={1}`일 때 T1 | 2 | — | fluid, organic, dramatic, premium | 잉크처럼 흐르고 말려 드는 색의 주름 |
| `grain-gradient` | generator | T1 | 1 | — | editorial, analog, bold, texture | 거친 인쇄 질감의 경계로 나뉜 색 띠 도형 |
| `light-trails` | generator | T1 | 1 | `ink` | light, technical, flow, speed | 곡선을 따라 흐르며 꼬리가 부드럽게 사라지는 빛줄기 |
| `line-waves` | generator | T1 | 1 | `ink` | calm, technical, elegant, night | 구획을 가로질러 일렁이는 가는 빛의 선 |
| `liquid-metal` | generator | T2 | 2 | — | premium, futuristic, bold, metal | 도형 위를 흐르며 윤곽을 따라 휘는 크롬 띠 |
| `mesh-gradient` | generator | T1 | 1 | — | calm, premium, soft, airy | 부드러운 색면이 서로 흘러드는 그라디언트 |
| `metaballs` | generator | T1 | 1 | — | playful, fluid, friendly, soft | 떠다니다 서로 녹아드는 말랑한 방울 |
| `neon` | generator | T1 | 1 | — | night, retro, bold, glow | 도형 윤곽을 따라 켜진 네온관. 하얗게 달아오른 코어, 색이 있는 헤일로, 선택적 깜빡임 |
| `overprint` | generator | T1 | 1 | `own` | print, graphic, editorial, playful | 해와 두 능선을 잉크 두 판으로 찍고, 겹친 곳에 셋째 색이 나온다 |
| `paper-texture` | generator | T0 | 1 | — | warm, crafted, editorial, calm | 결과 섬유와 접힌 자국이 있는 정지된 종이 한 장 |
| `plasma-volume` | generator | T2 | 2 | `ink` | dramatic, futuristic, energetic, night | 깊이 속에서 비틀리며 빛나는 플라즈마 막 |
| `silk` | generator | T1 | 1 | `own` | luxurious, calm, premium, fluid | 스튜디오 조명 아래 천천히 접히는 새틴 한 장 |
| `starfield` | generator | T1 | 1 | `ink` | night, dreamy, calm, futuristic | 깊이마다 다르게 흐르는 별의 층 |
| `shape-capsule` | shape | T1 | 1 | — | geometric, mask | 부호 거리로 그린 끝이 둥근 두꺼운 선분. 알약, 획, 자라는 막대 |
| `shape-circle` | shape | T1 | 1 | — | geometric, mask | 부호 거리로 그린 원. 마스크, 재질의 윤곽선, 원판 |
| `shape-ring` | shape | T1 | 1 | — | geometric, mask, progress | 부호 거리로 그린 고리, 또는 끝이 둥근 호. 진행 고리, 궤도, 외곽선 |
| `shape-rounded-box` | shape | T1 | 1 | — | geometric, mask | 부호 거리로 그린 모서리가 둥근 사각형. 카드·창 마스크, 프레임 |
| `svg-mask` | shape | T1 | 1 | — | brand, mask, logo | 같은 출처의 SVG 로고를 도형으로. 금속과 네온이 읽는 엣지 그라디언트를 함께 만든다 |
| `text-mask` | shape | T1 | 1 | — | editorial, mask, typographic | 페이지의 텍스트를 도형으로. 마스크나 재질의 윤곽선이 되고, 텍스트는 DOM에 그대로 남는다 |
| `cursor-light` | pointwise | T1 | 1 | — | premium, interactive, calm, glow | 아래 레이어 위에서 포인터를 따라다니는 부드러운 빛 |
| `dither` | pointwise | T1 | 1 | — | retro, pixel, graphic, bold | 아래 레이어를 토큰 색 팔레트로 Bayer 순서 디더링한다 |
| `gradient-map` | pointwise | T0 | 1 | — | bold, editorial, brand, graphic | 아래 레이어를 밝기에 따라 토큰 색 램프로 다시 칠한다. 정지점 두 개면 듀오톤 |
| `grain` | pointwise | T1 | 1 | — | analog, editorial, warm, texture | 아래 레이어 위에, 아래가 비어 있으면 페이지 위에 얹는 필름 그레인 |
| `halftone` | pointwise | T1 | 1 | — | print, retro, editorial, graphic, comic | 아래 레이어 위에 인쇄 망점을 얹는다. 종이 위 잉크, 아래 색 그대로, 또는 CMYK |
| `reveal` | pointwise | T1 | 1 | — | cinematic, bold, editorial | 바인딩을 따라 아래 레이어 위로 열리는 원, 둥근 상자, 와이프, 노이즈 디졸브 마스크 |
| `tone` | pointwise | T0 | 1 | — | cinematic, muted, vivid, finish | 아래 레이어의 노출, 대비, 채도를 고치고 필요하면 톤맵을 건다 |
| `vignette` | pointwise | T0 | 1 | — | cinematic, focus, calm, editorial | 아래 레이어를 모서리 쪽으로 어둡게, 투명하게 또는 토큰 색으로 물들인다 |
| `pointer-stir` | warp | T1 | 1 | — | playful, fluid, interactive | 포인터가 아래 레이어를 손가락으로 물감을 휘젓듯 끌고 간다 |
| `ripple` | warp | T1 | 1 | — | water, playful, calm, interactive | 한 점, 포인터 또는 스크롤이 미는 파면에서 아래 레이어를 밀어내는 동심 물결 |
| `swirl` | warp | T1 | 1 | — | psychedelic, playful, bold, motion | 아래 레이어를 한 점을 중심으로 비틀거나 극좌표로 감는다 |
| `bloom` | gather | T2 | 2 | — | glow, dreamy, cinematic, neon | 아래 레이어의 밝은 부분에서 번져 나오는 부드러운 빛 |
| `chromatic` | gather | T1 | 2 | — | glitch, cinematic, retro, motion | 렌즈 가장자리로 갈수록 또는 지정한 한 방향으로 빨강과 파랑을 분리한다 |
| `fluted-glass` | gather | T2 | 2 | — | premium, architectural, calm, glass | 아래 레이어 위에 얹는 골 유리. 골마다 굴절, 분산, 하이라이트 |
| `pixelate` | gather | T1 | 2 | — | retro, pixel, playful, glitch | 아래 레이어를 큰 네모 또는 둥근 픽셀로 바꾼다 |
| `progressive-blur` | gather | T2 | 2 | — | soft, depth, focus, glass | 아래 레이어의 한쪽 가장자리를 서서히 흐리게 하고 나머지는 선명하게 유지한다 |
| `trail` | history | T2 | 3 | — | playful, interactive, bold | 포인터가 아래 레이어 위에 서서히 사라지는 획을 그린다 |

## Props

### 생성기

#### `aurora`

`<Aurora>` · generator · T1 · 패스 1. 구획 위쪽을 흔들리며 가로지르는 빛의 커튼.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 2–8개 (`--color-glow-3`, `--color-info`, `--color-glow-1`)
- `amplitude`: 0–1 (0.5). 바인딩: `pointer`, `scroll`, `intro`
- `softness`: 0–1 (0.35)
- `height`: 0.1–1 (0.6). 바인딩: `scroll`, `intro`
- `reach`: 0–1 (0.5)
- `rays`: 0–1 (0.5). 세로 광선의 높이 변화
- `speed`: 0–2 (0.5)

- 라이트 테마에서는 어둠 위의 빛 대신 종이 위의 잉크로 그린다. 두 테마의 페이지 모두에 쓸 수 있다.

#### `aurora-volume`

`<AuroraVolume>` · generator · T2 · 패스 2. 밤하늘에 깊이 있게 겹쳐 서는 접힌 빛의 커튼.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 1–3개 (`--color-glow-3`, `--color-info`, `--color-glow-1`)
- `height`: 0.1–1 (0.6). 바인딩: `scroll`, `intro`
- `folds`: 0–1 (0.7). 바인딩: `pointer`, `scroll`
- `rays`: 0–1 (0.6). 가는 세로 광선의 명암
- `brightness`: 0–2 (1). 바인딩: `scroll`, `intro`
- `haze`: 0–1 (0.2)
- `speed`: 0–2 (0.5)

- 라이트 테마에서는 어둠 위의 빛 대신 종이 위의 잉크로 그린다. 두 테마의 페이지 모두에 쓸 수 있다.

#### `dot-field`

`<DotField>` · generator · T1 · 패스 1. 포인터 주위로 비켜나는 점 격자.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 1–8개 (`--color-line-strong`, `--color-primary`)
- `spacing`: 8–64 (24)
- `size`: 0.04–0.4 (0.12). 바인딩: `scroll`, `intro`
- `falloff`: 0.05–1 (0.3)
- `push`: 0–1 (0.6). 바인딩: `scroll`, `intro`
- `wave`: 0–1 (0.35). 바인딩: `scroll`, `intro`
- `speed`: 0–2 (0.5)

#### `flow-field`

`<FlowField>` · generator · T2; `levels={1}`일 때 T1 · 패스 2. 잉크처럼 흐르고 말려 드는 색의 주름.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 2–8개 (`--color-decor-1-soft`, `--color-surface`, `--color-decor-1`, `--color-decor-2`)
- `scale`: 0.5–4 (1.6)
- `warp`: 0–3 (1.4). 바인딩: `scroll`, `intro`, `pointer`
- `levels`: 1–2, 정수 (2). 컴파일 시점
- `speed`: 0–2 (0.4)

- 설정이 `levels={1}`일 때는 예산에서 T1로 센다(비용과 뷰포트당 T2 하나 규칙). 그릴 때는 T2 그대로다.

#### `grain-gradient`

`<GrainGradient>` · generator · T1 · 패스 1. 거친 인쇄 질감의 경계로 나뉜 색 띠 도형.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `shape`: `"wave"` | `"ripple"` | `"blob"` | `"sphere"` (`"wave"`). 컴파일 시점
- `colors`: 색 토큰 2–8개 (`--color-surface`, `--color-decor-1-soft`, `--color-decor-2`, `--color-primary`)
- `steps`: 2–16, 정수 (7)
- `softness`: 0–1 (0.3)
- `grain`: 0–1 (0.5). 바인딩: `scroll`, `intro`
- `speed`: 0–2 (0.5)

#### `light-trails`

`<LightTrails>` · generator · T1 · 패스 1. 곡선을 따라 흐르며 꼬리가 부드럽게 사라지는 빛줄기.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 1–6개 (`--color-glow-1`, `--color-info`, `--color-glow-3`)
- `count`: 3–24, 정수 (14)
- `width`: 0.5–4 (1.2)
- `bend`: 0–1 (0.65). 바인딩: `pointer`, `scroll`, `intro`
- `tail`: 0.05–0.65 (0.3)
- `speed`: 0–2 (0.45)
- `progress`: 0–1 (0). 바인딩: `scroll`, `intro`

- 라이트 테마에서는 어둠 위의 빛 대신 종이 위의 잉크로 그린다. 두 테마의 페이지 모두에 쓸 수 있다.

#### `line-waves`

`<LineWaves>` · generator · T1 · 패스 1. 구획을 가로질러 일렁이는 가는 빛의 선.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 1–8개 (`--color-glow-3`, `--color-glow-2`, `--color-glow-1`)
- `count`: 1–12, 정수 (7)
- `amplitude`: 0–1 (0.5). 바인딩: `pointer`, `scroll`, `intro`
- `spread`: 0–1 (0.35). 바인딩: `scroll`, `intro`
- `glow`: 0–2 (0.6). 바인딩: `scroll`, `intro`
- `width`: 0.5–4 (1.2)
- `pull`: 0–1 (0.5)
- `speed`: 0–2 (0.4)

- 라이트 테마에서는 어둠 위의 빛 대신 종이 위의 잉크로 그린다. 두 테마의 페이지 모두에 쓸 수 있다.

#### `liquid-metal`

`<LiquidMetal>` · generator · T2 · 패스 2. 도형 위를 흐르며 윤곽을 따라 휘는 크롬 띠.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `shape`: 같은 캔버스에 있는 shape 레이어의 `id`. 금속이 채우는 shape 레이어
- `stops`: `{ color, at }` 정지점 2–8개 (`--color-fg` 위치 0, `--color-fg` 위치 0.5, `--color-fg-subtle` 위치 0.72, `--color-fg-subtle` 위치 0.86, `--color-fg` 위치 1). 띠 한 주기. 처음과 끝을 같은 색으로 두면 이음매 없이 반복된다
- `repetition`: 0.5–12 (3). 캔버스 높이에 들어가는 띠 주기 수
- `bend`: 0–4 (1.6). 띠가 윤곽을 따라 안쪽으로 휘는 정도
- `distortion`: 0–1.5 (0.35). 바인딩: `scroll`, `intro`, `pointer`; 노이즈가 띠를 일렁이게 하는 정도
- `shift`: 0–0.3 (0.05). 빨강·파랑 위상 차이. 띠 경계의 색 번짐
- `angle`: -180–180 (70)
- `speed`: 0–2 (0.25). 띠가 초당 흐르는 주기 수. 시계에 곱해지므로 바인딩하지 않는다
- `bevel`: 2–200 (24). 엣지 그라디언트가 없는 도형에서 거리로 만드는 경사 폭(CSS px)

- shape 레이어를 읽는다: `shape`에 그 레이어의 `id`를 준다. 없으면 그릴 윤곽이 없다.
- 함께 설치된다: `shape-circle`, `svg-mask`, `text-mask`.

#### `mesh-gradient`

`<MeshGradient>` · generator · T1 · 패스 1. 부드러운 색면이 서로 흘러드는 그라디언트.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 2–8개 (`--color-decor-1-soft`, `--color-surface`, `--color-decor-1`, `--color-decor-2`)
- `count`: 2–8, 정수 (4)
- `swirl`: -1–1 (0.1). 바인딩: `pointer`, `scroll`
- `distortion`: 0–1 (0.8). 바인딩: `scroll`, `intro`
- `speed`: 0–2 (0.6)

#### `metaballs`

`<Metaballs>` · generator · T1 · 패스 1. 떠다니다 서로 녹아드는 말랑한 방울.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 1–8개 (`--color-primary`, `--color-info`, `--color-glow-2`)
- `count`: 1–8, 정수 (8)
- `size`: 0.04–0.3 (0.12). 바인딩: `scroll`, `intro`
- `gooeyness`: 0–1 (0.7). 바인딩: `scroll`, `intro`
- `reach`: 0–1 (0.6)
- `speed`: 0–2 (0.4)

#### `neon`

`<Neon>` · generator · T1 · 패스 1. 도형 윤곽을 따라 켜진 네온관. 하얗게 달아오른 코어, 색이 있는 헤일로, 선택적 깜빡임.

이 레이어의 자동 재생을 멈추려면 `flicker` 값을 모두 0으로 둔다.

- `shape`: 같은 캔버스에 있는 shape 레이어의 `id`. 네온관이 따라가는 shape 레이어
- `color`: 색 토큰 하나 (`--color-primary`)
- `width`: 0–48 (3). 관의 굵기(CSS px). 0이면 도형 전체가 켜진다
- `glow`: 2–80 (22). 바인딩: `scroll`, `intro`, `pointer`; 헤일로 반지름(CSS px). 이 값의 두 배에서 0이 된다
- `intensity`: 0–3 (1). 바인딩: `scroll`, `intro`, `pointer`
- `flicker`: 0–1 (0.15). 빛이 부드럽게 어두워지는 정도

- shape 레이어를 읽는다: `shape`에 그 레이어의 `id`를 준다. 없으면 그릴 윤곽이 없다.
- 함께 설치된다: `shape-rounded-box`, `text-mask`.

#### `overprint`

`<Overprint>` · generator · T1 · 패스 1. 해와 두 능선을 잉크 두 판으로 찍고, 겹친 곳에 셋째 색이 나온다.

- `colors`: 색 토큰 2–2개 (`--color-graphic-5`, `--color-graphic-1`)
- `second`: 0–1 (1). 바인딩: `scroll`, `intro`
- `slip`: 0–40 (5). 바인딩: `scroll`, `intro`
- `size`: 4–40 (9)

- 라이트 테마에서는 이 효과만의 다른 그림을 그린다. 두 테마의 페이지 모두에 쓸 수 있다.

#### `paper-texture`

`<PaperTexture>` · generator · T0 · 패스 1. 결과 섬유와 접힌 자국이 있는 정지된 종이 한 장.

- `color`: 색 토큰 하나 (`--color-surface-subtle`)
- `grain`: 0–1 (0.5)
- `fibers`: 0–1 (0.5)
- `folds`: 0–4, 정수 (2)
- `crease`: 0–1 (0.5)
- `scale`: 0.5–2 (1)

#### `plasma-volume`

`<PlasmaVolume>` · generator · T2 · 패스 2. 깊이 속에서 비틀리며 빛나는 플라즈마 막.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 1–3개 (`--color-glow-1`, `--color-info`, `--color-glow-3`)
- `density`: 0–1 (0.5). 바인딩: `scroll`, `intro`
- `twist`: -1–1 (0.4). 바인딩: `pointer`, `scroll`
- `center`: [x, y] -0.5–1.5 ([0.5, 0.7])
- `speed`: 0–2 (0.5)

- 라이트 테마에서는 어둠 위의 빛 대신 종이 위의 잉크로 그린다. 두 테마의 페이지 모두에 쓸 수 있다.

#### `silk`

`<Silk>` · generator · T1 · 패스 1. 스튜디오 조명 아래 천천히 접히는 새틴 한 장.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 1–8개 (`--color-primary`, `--color-info`)
- `detail`: 1–8, 정수 (5)
- `scale`: 0.5–2.5 (1)
- `sheen`: 0–1 (0.6). 바인딩: `pointer`, `scroll`, `intro`
- `light`: -1–1 (-0.5). 바인딩: `pointer`, `scroll`
- `speed`: 0–1.5 (0.3)

- 라이트 테마에서는 이 효과만의 다른 그림을 그린다. 두 테마의 페이지 모두에 쓸 수 있다.

#### `starfield`

`<Starfield>` · generator · T1 · 패스 1. 깊이마다 다르게 흐르는 별의 층.

이 레이어의 자동 재생을 멈추려면 `speed`, `twinkle` 값을 모두 0으로 둔다.

- `colors`: 색 토큰 1–8개 (`--color-fg`, `--color-info`, `--color-warning`)
- `density`: 0.05–1 (0.45). 바인딩: `scroll`, `intro`
- `depth`: 1–3, 정수 (3)
- `size`: 0.5–3 (1)
- `twinkle`: 0–1 (0.5)
- `parallax`: 0–1 (0.5)
- `warp`: 0–1 (0). 바인딩: `scroll-velocity`, `scroll`, `intro`
- `speed`: 0–2 (0.3)

- 라이트 테마에서는 어둠 위의 빛 대신 종이 위의 잉크로 그린다. 두 테마의 페이지 모두에 쓸 수 있다.

### 도형과 마스크

#### `shape-capsule`

`<ShapeCapsule>` · shape · T1 · 패스 1. 부호 거리로 그린 끝이 둥근 두꺼운 선분. 알약, 획, 자라는 막대.

- `from`: [x, y] ([0.3, 0.5]). 바인딩: `pointer`, `scroll`, `intro`
- `to`: [x, y] ([0.7, 0.5]). 바인딩: `pointer`, `scroll`, `intro`
- `radius`: 0–2048 (0.08). 바인딩: `scroll`, `intro`
- `units`: `"uv"` | `"px"` | `"anchor"` (`"uv"`). uv: 캔버스 위 0–1 위치(y 위쪽), 크기는 짧은 변에 대한 비율. px: 캔버스 왼쪽 아래 기준 CSS px. anchor: data-effect-anchor="<id>"가 붙은 요소의 상자 위에서 uv와 같다
- `with`: 같은 캔버스에 있는 shape 레이어의 `id`. 합칠 다른 shape 레이어의 id
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). 바인딩: `scroll`, `intro`; 합치는 경계의 폭(CSS px, smin). 0이면 딱 떨어진다

#### `shape-circle`

`<ShapeCircle>` · shape · T1 · 패스 1. 부호 거리로 그린 원. 마스크, 재질의 윤곽선, 원판.

- `center`: [x, y] ([0.5, 0.5]). 바인딩: `pointer`, `scroll`, `intro`
- `radius`: 0–4096 (0.25). 바인딩: `pointer`, `scroll`, `intro`
- `units`: `"uv"` | `"px"` | `"anchor"` (`"uv"`). uv: 캔버스 위 0–1 위치(y 위쪽), 크기는 짧은 변에 대한 비율. px: 캔버스 왼쪽 아래 기준 CSS px. anchor: data-effect-anchor="<id>"가 붙은 요소의 상자 위에서 uv와 같다
- `with`: 같은 캔버스에 있는 shape 레이어의 `id`. 합칠 다른 shape 레이어의 id
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). 바인딩: `scroll`, `intro`; 합치는 경계의 폭(CSS px, smin). 0이면 딱 떨어진다

#### `shape-ring`

`<ShapeRing>` · shape · T1 · 패스 1. 부호 거리로 그린 고리, 또는 끝이 둥근 호. 진행 고리, 궤도, 외곽선.

- `center`: [x, y] ([0.5, 0.5]). 바인딩: `pointer`, `scroll`, `intro`
- `radius`: 0–4096 (0.3). 바인딩: `pointer`, `scroll`, `intro`
- `thickness`: 0–1024 (0.04). 바인딩: `scroll`, `intro`
- `arc`: 0–360 (360). 바인딩: `scroll`, `intro`, `pointer`; 그리는 고리의 각도. 360이면 고리 전체
- `angle`: -360–360 (90). 바인딩: `scroll`, `time`; 호의 가운데가 향하는 각도(90: 위)
- `units`: `"uv"` | `"px"` | `"anchor"` (`"uv"`). uv: 캔버스 위 0–1 위치(y 위쪽), 크기는 짧은 변에 대한 비율. px: 캔버스 왼쪽 아래 기준 CSS px. anchor: data-effect-anchor="<id>"가 붙은 요소의 상자 위에서 uv와 같다
- `with`: 같은 캔버스에 있는 shape 레이어의 `id`. 합칠 다른 shape 레이어의 id
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). 바인딩: `scroll`, `intro`; 합치는 경계의 폭(CSS px, smin). 0이면 딱 떨어진다

#### `shape-rounded-box`

`<ShapeRoundedBox>` · shape · T1 · 패스 1. 부호 거리로 그린 모서리가 둥근 사각형. 카드·창 마스크, 프레임.

- `center`: [x, y] ([0.5, 0.5]). 바인딩: `pointer`, `scroll`, `intro`
- `size`: [x, y] ([0.6, 0.5]). 바인딩: `scroll`, `intro`; 너비와 높이. uv·anchor 단위에서는 프레임 너비·높이에 대한 비율
- `radius`: 0–2048 (0.06). 바인딩: `scroll`, `intro`; 모서리 반지름. 짧은 변의 절반까지
- `units`: `"uv"` | `"px"` | `"anchor"` (`"uv"`). uv: 캔버스 위 0–1 위치(y 위쪽), 크기는 짧은 변에 대한 비율. px: 캔버스 왼쪽 아래 기준 CSS px. anchor: data-effect-anchor="<id>"가 붙은 요소의 상자 위에서 uv와 같다
- `with`: 같은 캔버스에 있는 shape 레이어의 `id`. 합칠 다른 shape 레이어의 id
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). 바인딩: `scroll`, `intro`; 합치는 경계의 폭(CSS px, smin). 0이면 딱 떨어진다

#### `svg-mask`

`<SvgMask>` · shape · T1 · 패스 1. 같은 출처의 SVG 로고를 도형으로. 금속과 네온이 읽는 엣지 그라디언트를 함께 만든다.

- `pad`: 4–160 (32). 거리장이 로고 둘레로 덮는 CSS px. 네온 글로우의 두 배 이상으로 둔다
- `grow`: -32–64 (0). 바인딩: `scroll`, `intro`, `pointer`; 윤곽선을 바깥(양수)이나 안으로 옮기는 CSS px
- `with`: 같은 캔버스에 있는 shape 레이어의 `id`. 합칠 다른 shape 레이어의 id
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). 바인딩: `scroll`, `intro`

- CPU에서 필드 텍스처를 한 번 만들고 캐시한다(프레임마다가 아니다). 원본이 바뀌면 다시 만든다.

#### `text-mask`

`<TextMask>` · shape · T1 · 패스 1. 페이지의 텍스트를 도형으로. 마스크나 재질의 윤곽선이 되고, 텍스트는 DOM에 그대로 남는다.

- `pad`: 4–160 (48). 거리장이 텍스트 둘레로 덮는 CSS px. 네온 글로우의 두 배 이상으로 둔다
- `grow`: -32–64 (0). 바인딩: `scroll`, `intro`, `pointer`; 윤곽선을 바깥(양수)이나 안으로 옮기는 CSS px
- `with`: 같은 캔버스에 있는 shape 레이어의 `id`. 합칠 다른 shape 레이어의 id
- `combine`: `"union"` | `"subtract"` | `"intersect"` (`"union"`)
- `smooth`: 0–400 (0). 바인딩: `scroll`, `intro`

- CPU에서 필드 텍스처를 한 번 만들고 캐시한다(프레임마다가 아니다). 원본이 바뀌면 다시 만든다.

### pointwise 레이어: 색, 마무리, 빛

#### `cursor-light`

`<CursorLight>` · pointwise · T1 · 패스 1. 아래 레이어 위에서 포인터를 따라다니는 부드러운 빛.

- `color`: 색 토큰 하나 (`--color-decor-glow`). 빛의 색. glow 토큰이나 다른 진한 토큰을 쓴다. subtle 토큰은 다크 테마에서 어두워진다
- `radius`: 20–1200 (260). 바인딩: `scroll`, `intro`; 빛이 끝나는 거리(CSS px)
- `strength`: 0–2 (0.9). 바인딩: `pointer`, `scroll`, `intro`
- `follow`: `true` | `false` (`true`). 포인터 위에 놓인다. false면 position에 고정한다
- `position`: [x, y] ([0.5, 0.6]). 바인딩: `pointer`, `scroll`, `intro`; 빛이 머무는 위치(uv, y 위쪽)
- `idle`: 0–1 (0). 포인터가 없을 때 쉬는 자리의 세기(비율)

#### `dither`

`<Dither>` · pointwise · T1 · 패스 1. 아래 레이어를 토큰 색 팔레트로 Bayer 순서 디더링한다.

- `colors`: 색 토큰 2–8개 (`--color-surface-inverse`, `--color-primary`, `--color-primary-subtle`)
- `matrix`: `"2"` | `"4"` | `"8"` (`"4"`)
- `pixel`: 1–8 (2)
- `contrast`: 0.5–2 (1)

#### `gradient-map`

`<GradientMap>` · pointwise · T0 · 패스 1. 아래 레이어를 밝기에 따라 토큰 색 램프로 다시 칠한다. 정지점 두 개면 듀오톤.

- `stops`: `{ color, at }` 정지점 2–8개 (`--color-surface-inverse` 위치 0, `--color-primary` 위치 0.55, `--color-primary-subtle` 위치 1)
- `low`: 0–1 (0)
- `high`: 0–1 (1)
- `stepped`: `true` | `false` (`false`)
- `invert`: `true` | `false` (`false`). 네거티브. 어두운 곳이 램프의 밝은 끝 색을 받는다

#### `grain`

`<Grain>` · pointwise · T1 · 패스 1. 아래 레이어 위에, 아래가 비어 있으면 페이지 위에 얹는 필름 그레인.

이 레이어의 자동 재생을 멈추려면 `amount` 값을 모두 0으로 둔다.

- `amount`: 0–0.3 (0.06). 바인딩: `scroll`, `intro`

#### `halftone`

`<Halftone>` · pointwise · T1 · 패스 1. 아래 레이어 위에 인쇄 망점을 얹는다. 종이 위 잉크, 아래 색 그대로, 또는 CMYK.

- `mode`: `"ink"` | `"color"` | `"cmyk"` (`"ink"`). 컴파일 시점
- `size`: 4–40 (8). 바인딩: `scroll`, `intro`
- `angle`: 0–90 (45)
- `ink`: 색 토큰 하나 (`--color-fg`)
- `paper`: 색 토큰 하나 (`--color-surface`)

#### `reveal`

`<Reveal>` · pointwise · T1 · 패스 1. 바인딩을 따라 아래 레이어 위로 열리는 원, 둥근 상자, 와이프, 노이즈 디졸브 마스크.

- `shape`: `"circle"` | `"rounded-box"` | `"wipe"` | `"dissolve"` (`"rounded-box"`). 컴파일 시점; 마스크 모양
- `open`: 0–1 (1). 바인딩: `intro`, `scroll`; 0은 닫힘(또는 시작 상자), 1은 캔버스 전체
- `center`: [x, y] 0–1 ([0.5, 0.5]). 원과 상자가 시작하는 곳. uv(y는 위쪽)
- `start`: [x, y] 0–1 ([0.6, 0.5]). rounded-box: open 0일 때의 너비와 높이. 캔버스에 대한 비율
- `radius`: 0–160 (24). rounded-box: open 0일 때의 모서리 반지름(CSS px). open 1에서 0이 된다
- `angle`: 0–360 (90). wipe: 나아가는 방향(도). 90은 위쪽
- `scale`: 16–480 (96). dissolve: 노이즈 무늬의 크기(CSS px)
- `softness`: 0–64 (1). 가장자리 폭(CSS px). 1이면 또렷한 안티에일리어싱 경계

#### `tone`

`<Tone>` · pointwise · T0 · 패스 1. 아래 레이어의 노출, 대비, 채도를 고치고 필요하면 톤맵을 건다.

- `exposure`: -3–3 (0)
- `contrast`: 0–2 (1)
- `saturation`: 0–2 (1)
- `tonemap`: `"none"` | `"reinhard"` | `"tanh"` | `"aces"` (`"none"`). 컴파일 시점

#### `vignette`

`<Vignette>` · pointwise · T0 · 패스 1. 아래 레이어를 모서리 쪽으로 어둡게, 투명하게 또는 토큰 색으로 물들인다.

- `mode`: `"darken"` | `"fade"` | `"tint"` (`"darken"`). 컴파일 시점
- `radius`: 0–1.5 (0.75)
- `softness`: 0.05–1.5 (0.6)
- `strength`: 0–1 (0.6)
- `center`: [x, y] 0–1 ([0.5, 0.5])
- `color`: 색 토큰 하나 (`--color-surface`)

### 워프

#### `pointer-stir`

`<PointerStir>` · warp · T1 · 패스 1. 포인터가 아래 레이어를 손가락으로 물감을 휘젓듯 끌고 간다.

- `radius`: 8–400 (90). 경로 둘레로 휘젓는 범위(CSS px)
- `strength`: 0–2 (0.6). 바인딩: `scroll`, `intro`
- `swirl`: -1–1 (0.35). 경로 둘레로 도는 정도. 부호가 방향을 정한다
- `life`: 100–4000 (900). 경로의 점이 휘젓기를 멈추기까지의 ms

#### `ripple`

`<Ripple>` · warp · T1 · 패스 1. 한 점, 포인터 또는 스크롤이 미는 파면에서 아래 레이어를 밀어내는 동심 물결.

이 레이어의 자동 재생을 멈추려면 `speed` 값을 모두 0으로 둔다.

- `center`: [x, y] 0–1 ([0.5, 0.5])
- `follow`: `true` | `false` (`false`)
- `amplitude`: 0–0.05 (0.012). 바인딩: `scroll`, `intro`, `scroll-velocity`
- `frequency`: 2–60 (14)
- `speed`: -2–2 (0.4)
- `decay`: 0–8 (1.5)
- `reach`: 0–2 (2). 바인딩: `scroll`, `intro`

#### `swirl`

`<Swirl>` · warp · T1 · 패스 1. 아래 레이어를 한 점을 중심으로 비틀거나 극좌표로 감는다.

- `mode`: `"swirl"` | `"polar"` (`"swirl"`). 컴파일 시점
- `amount`: -6–6 (1.5). 바인딩: `time`, `pointer`, `scroll`, `intro`
- `radius`: 0.05–1.5 (0.6)
- `center`: [x, y] 0–1 ([0.5, 0.5])

### gather

#### `bloom`

`<Bloom>` · gather · T2 · 패스 2. 아래 레이어의 밝은 부분에서 번져 나오는 부드러운 빛.

- `intensity`: 0–3 (1). 바인딩: `scroll`, `intro`, `pointer`
- `threshold`: 0–1 (0.1)
- `knee`: 0–0.5 (0.08). 밝기 기준 주변의 부드러운 전환 폭
- `radius`: 0–1 (0.5)

- 함께 설치된다: `tone`.

#### `chromatic`

`<Chromatic>` · gather · T1 · 패스 2. 렌즈 가장자리로 갈수록 또는 지정한 한 방향으로 빨강과 파랑을 분리한다.

- `amount`: 0–0.04 (0.008). 바인딩: `scroll`, `intro`, `pointer`, `scroll-velocity`
- `mode`: `"radial"` | `"directional"` (`"radial"`). 렌즈 가장자리 또는 한 방향으로 색 분리
- `angle`: -180–180 (0). `mode` = `directional`일 때 표시; 한 방향 모드의 분리 각도(도)
- `falloff`: 0–4 (1.5). `mode` = `radial`일 때 표시
- `center`: [x, y] 0–1 ([0.5, 0.5]). `mode` = `radial`일 때 표시

#### `fluted-glass`

`<FlutedGlass>` · gather · T2 · 패스 2. 아래 레이어 위에 얹는 골 유리. 골마다 굴절, 분산, 하이라이트.

- `size`: 6–400 (36). 골 하나의 너비(CSS px)
- `angle`: -90–90 (0). 0이면 세로 골, 90이면 가로 골
- `refraction`: 0–2 (0.5). 바인딩: `scroll`, `intro`, `pointer`
- `dispersion`: 0–0.5 (0.12)
- `highlight`: 0–1 (0.3)

#### `pixelate`

`<Pixelate>` · gather · T1 · 패스 2. 아래 레이어를 큰 네모 또는 둥근 픽셀로 바꾼다.

- `size`: 1–64 (12). 바인딩: `scroll`, `intro`, `scroll-velocity`
- `shape`: `"square"` | `"circle"` (`"square"`). 컴파일 시점
- `gap`: 0–0.6 (0)

#### `progressive-blur`

`<ProgressiveBlur>` · gather · T2 · 패스 2. 아래 레이어의 한쪽 가장자리를 서서히 흐리게 하고 나머지는 선명하게 유지한다.

- `edge`: `"bottom"` | `"top"` | `"left"` | `"right"` (`"bottom"`)
- `radius`: 0–48 (20). 바인딩: `scroll`, `intro`, `pointer`
- `extent`: 0.05–1 (0.52). 바인딩: `scroll`, `intro`

### history

#### `trail`

`<Trail>` · history · T2 · 패스 3. 포인터가 아래 레이어 위에 서서히 사라지는 획을 그린다.

- `color`: 색 토큰 하나 (`--color-primary`)
- `width`: 2–200 (28). 바인딩: `scroll`, `intro`; 획 굵기(CSS px)
- `fade`: 50–5000 (700). τ: 획이 37%로 옅어지는 ms
- `softness`: 0–1 (0.6). 획 가장자리가 안쪽으로 번지는 정도

## 레시피

| 레시피 | 표면 | 무게 | 반복 | 스크롤 읽음 | 필요 | 하는 일 |
| --- | --- | --- | --- | --- | --- | --- |
| `art-stage` | marketing | heavy | 예 | 아니오 | — | 페이지만의 그림 하나를 2D나 WebGL로 직접 그리는 자리. 컨텍스트, 크기, 시계, 일시정지, 동작 줄이기, 대체 그림은 여기서 맡고 무엇을 그릴지는 정하지 않는다 |
| `edge-glint` | marketing | light | 아니오 | 아니오 | — | 포인터를 올리거나 초점을 옮기거나 활성화할 때 표면 가장자리를 한 번 지나가는 빛 |
| `marquee` | marketing | heavy | 예 | 아니오 | — | 멈출 수 있는 장식용 로고 띠. 복제본은 입력을 받지 않는다. 링크나 버튼이 있거나 동작 줄이기를 켜면 줄바꿈하는 정적 목록 하나로 표시한다 |
| `motion-config` | app | light | 아니오 | 아니오 | `motion` | PotteryMotionConfig: 모션 바탕의 동작 줄이기 설정(시스템 설정 또는 data-motion="reduce")을 Motion의 MotionConfig에 넘긴다. Motion을 쓰는 레시피는 모두 이 아래에서 그린다 |
| `motion-highlight` | app | light | 아니오 | 아니오 | `motion` | 세그먼트, 툴바, 메뉴, 내비게이션 목록이 함께 쓰는 하이라이트가 Motion의 layoutId로 선택한 항목(또는 포인터와 키보드 포커스가 있는 항목)으로 미끄러진다. 키보드도 같은 모션이고, 동작 줄이기에서는 바로 옮겨 간다 |
| `number-roll` | app | light | 아니오 | 아니오 | `motion` | 값이 바뀌면 바뀐 자리의 숫자만 새 값으로 굴러가는 숫자. @/lib/format으로 쓰고(만·억, 원), 첫 렌더는 멈춰 있으며, 하나의 값으로 읽히고, 고정폭 숫자를 쓰며, 동작 줄이기에서는 바로 바뀐다 |
| `parallax-depth` | marketing | light | 아니오 | 예 | — | 구획이 지나갈 때 장식 레이어 셋이 서로 다른 속도로 움직인다. 글과 컨트롤은 움직이지 않는다 |
| `route-transition` | app | light | 아니오 | 아니오 | — | 페이지를 옮길 때 이전 페이지가 사라지고 새 페이지가 살짝 떠오르며 나타난다. React 19.3의 <ViewTransition>을 쓰고(이전 React는 routeTransition()), 포커스를 새 페이지의 제목으로 옮긴다. 동작 줄이기에서는 교차 페이드만 남는다 |
| `scene-expand` | marketing | heavy | 아니오 | 예 | — | 스크롤하면 카드 속 미디어가 무대 전체로 커지고 제목은 뒤로 물러난다 |
| `scene-horizontal` | marketing | heavy | 아니오 | 예 | — | 세로 스크롤이 항목 트랙을 옆으로 움직이고, 포커스된 항목은 보이는 곳으로 스크롤된다 |
| `scene-shader` | marketing | heavy | 아니오 | 예 | — | 셰이더 값이 스크롤 진행도를 바로 따르는 고정 무대 |
| `scene-stack` | marketing | heavy | 아니오 | 예 | — | 스크롤하면 카드가 차례로 쌓이고 뒤에 깔린 카드는 작아지며 어두워진다 |
| `scene-steps` | marketing | heavy | 아니오 | 예 | — | 단계 글이 지나가는 동안 고정된 비주얼의 이펙트 값이 단계마다의 프리셋 사이를 오간다 |
| `scene-text-scrub` | marketing | heavy | 아니오 | 예 | — | 스크롤하면 문장의 단어가 흐린 색에서 본문 색으로 바뀐다. 보조 기술은 문장을 쓴 그대로 읽는다 |
| `scroll-progress` | marketing | light | 아니오 | 예 | — | 읽는 사람이 스크롤하는 만큼 차오르는 위쪽의 가는 막대. CSS 스크롤 타임라인으로 움직인다 |
| `scroll-reveal` | marketing | light | 아니오 | 예 | — | 블록이 화면에 들어오는 동안 떠오르며 나타난다. CSS 뷰 타임라인으로 움직이고, 화면에 다 들어오면 다 보이며, 미지원 브라우저와 동작 줄이기에서는 늘 보인다 |
| `scroll-scene` | marketing | heavy | 아니오 | 예 | — | 레이어, 단계, 이펙트가 스크롤 진행도를 따르는 고정 무대. CSS view timeline과 이펙트 런타임으로 움직인다 |
| `section-tone-shift` | marketing | light | 아니오 | 예 | — | 경계가 지나갈 때 배경 토큰과 이펙트 팔레트가 다음 구획의 것으로 바뀐다 |
| `split-text` | marketing | light | 아니오 | 예 | `motion` | 제목이 처음 화면에 들어올 때 어절이나 글자 단위로 차례로 떠오른다. 한 문장으로 읽히고, 이미 본 글은 숨기지 않으며, 동작 줄이기에서는 처음부터 온전하다 |
| `spotlight-card` | marketing | light | 아니오 | 아니오 | — | 마우스나 펜 아래에서 표면과 테두리가 밝아지는 카드. 터치에서는 정적이고, 리스너는 AbortController 하나로 정리하며, 빛은 보조 기술에서 숨긴다 |
| `tilt-card` | marketing | light | 아니오 | 아니오 | — | 장식 그림이 마우스나 펜 쪽으로 최대 --motion-tilt도만큼 기우는 마케팅 카드. 카드와 글자, 컨트롤은 평평하게 있다. 터치와 동작 줄이기에서는 평평하다 |
