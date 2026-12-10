<!-- 사람이 읽는 한국어판이다. 에이전트는 SKILL.md를 읽는다. 규칙 id, 섹션 수, 표의 행 수는 SKILL.md와 같아야 한다(스킬 lint가 확인한다). -->

# 몰입형

> 볼거리는 뿌리는 것이 아니라 아껴 쓰는 것이다: 뷰포트 하나에 한 장면, 카탈로그로 만들고, 예산 안에서, 필름스트립으로 확인한다.

쓰는 때: Pottery 프로젝트의 페이지가 인상을 남기거나 이야기를 들려줘야 할 때(출시·제품 랜딩, 캠페인, 포트폴리오, 로그인 화면, 빈 상태). 셰이더 배경, 스크롤 장면, 포인터 반응이 여기에 든다. 누군가 어떤 화면을 화려하게, 극적으로, 움직이게 해 달라고 할 때도 쓴다. 효과를 어디에 둘지 정하고, 카탈로그 레이어를 페이지 예산 안에서 쌓고, 필름스트립에 보이는 문제를 고친다.

효과는 `<EffectCanvas>`(`@/lib/effects`) 안에 쌓는 셰이더 레이어다. 레시피는 설치해서 쓰는 스크롤·포인터 모션 조각이고, `ScrollScene`과 장면 레시피가 여기에 든다. `pottery find --kind effect`와 `pottery find --kind recipe`가 이 프로젝트의 레지스트리에 있는 것을 보여 주고, `pottery add mesh-gradient`가 필요한 런타임과 함께 설치한다. 컴포넌트와 상태 변화의 모션은 `pottery-motion`이 다룬다. 감소된 모션이 필요하다는 규칙은 `pottery-a11y`(A7)의 것이고, 효과에서는 런타임이 지킨다. 시계는 정지 프레임에서 멈추고, 장면은 고정을 풀고, 포인터 반응은 꺼진다.

## 규칙

- **I1** 어디에. 효과, 스크롤 장면, marketing 레시피는 랜딩, 제품 소개, 캠페인, 포트폴리오 페이지와 로그인 화면, 빈 상태에 쓴다. 사람이 일하는 화면(표, 폼, 대시보드, 설정)에는 상태 변화 모션만 쓴다. 레시피의 `surface`가 어느 쪽 것인지 말해 준다(Drift `scene-in-app`). 앱 화면을 화려하게 해 달라는 요청을 받으면 왜 안 되는지 말하고, 효과 없이 화면을 만든다.
- **I2** 초점 하나. 뷰포트 하나에 주인공은 하나다. 룩을 맡은 캔버스 하나이고, 그 안의 T2 레이어는 하나까지다. 함께 보이는 나머지는 받쳐 준다. 조용한 DOM 모션을 두거나 아무것도 두지 않는다.
- **I3** 문법의 순서대로 아래에서 위로 쌓는다: 생성기(하나에서 셋, 블렌드로 섞는다), 워프, 색 매핑, 도형이나 마스크, 마무리, 인터랙션. 레이어는 형제로 평평하게 둔다. 중첩은 효과를 일부 레이어에만 적용할 때만 쓴다(Drift `effect-nesting`). 마무리(`grain`, `vignette`)는 맨 위에 한 번만 둔다. 레이어를 숨길 때는 `visible={false}`를 쓴다. `opacity={0}`은 그대로 그리므로 쓰지 않는다(Drift `effect-hidden-by-opacity`). [룩 표](references/looks.ko.md)에서 가장 가까운 행을 골라 값을 바꾼다. 모든 prop, 범위, 바인딩은 [카탈로그](references/catalog.ko.md)에 있다.
- **I4** 예산. 한 페이지의 레이어 비용은 합쳐서 8까지다(레이어마다 T1 = 1, T2 = 3, T3 = 5). WebGL 컨텍스트는 하나, 캔버스 하나의 패스는 셋까지, 뷰포트 하나의 T2 레이어는 하나까지다(Drift `effect-page-budget`). 레이어는 자기 등급으로 세되, 카탈로그가 그 설정에 더 낮은 등급을 적어 두었으면 그 등급으로 센다(`flow-field`는 `levels={1}`일 때 T1). T2 필드나 gather는 극적인 요소 하나에 쓴다. T3는 사용자가 말로 요청했을 때만 쓴다.
- **I5** 읽힘. 효과 위의 글은 표면 위에 두거나, 표면 토큰으로 만든 scrim 위에 둔다. `text-over-effect`가 필름스트립의 모든 지점에서, 두 테마 모두 통과해야 한다. 효과가 직접 그리는 글(`text-mask`로 그린 제목, `neon`이나 `liquid-metal`을 입힌 제목)도 페이지에 실제 텍스트로 남기고 `text-in-effect`를 통과시킨다. 거기서 경고가 나오면 그 프레임을 눈으로 보고 판단한다. 빛을 그리는데 카탈로그에 라이트 테마 처리가 없는 효과는 두 테마 모두에서 어두운 면 위에 둔다. 첫 화면의 글은 처음부터 페이지에 있다. 숨겼다가 보여 주지 않는다.
- **I6** 우리 도구만. 카탈로그가 먼저다. 어떤 조합으로도 룩이 안 나올 때만 표준 조각만 쓰는 `defineEffect`로 간다(아래). three, gsap, lenis 같은 바깥의 렌더링·셰이더·스크롤 라이브러리를 쓰지 않고(Drift `immersive-import`), WebGL 컨텍스트를 직접 만들지 않고(Drift `raw-webgl`), 다른 프로젝트의 셰이더 코드를 옮겨 오지 않는다.
- **I7** 토큰과 로컬 파일. 색 prop에는 토큰 변수만 넘긴다(Drift `effect-color-literal`). 포스터, 마스크, 이미지, 폰트는 프로젝트 안의 파일이다. 실행 중에 가져오는 것은 없다(Drift `effect-remote-asset`).
- **I8** 보고 고친다. 페이지나 섹션의 스토리에 `tags: ["immersive"]`를 붙이고 `pottery verify`를 돌린다. 필름스트립과 효과 검사 결과를 읽고, 보이는 문제를 고친 뒤 다시 돌린다.

## 스택

```tsx
<EffectCanvas poster="still" className="absolute inset-0 -z-10">
  <FlowField warp={{ bind: "scroll", to: [0.8, 2] }} />                      {/* 생성기: T2 주인공 */}
  <Swirl amount={{ bind: "pointer", axis: "x", to: [-0.2, 0.2] }} />         {/* 워프 */}
  <GradientMap stops={[{ color: "--color-surface-inverse", at: 0 }, { color: "--color-primary", at: 1 }]} />  {/* 색 매핑 */}
  <Reveal shape="circle" open={{ bind: "intro", to: [0, 1] }} />            {/* 마스크 */}
  <Grain amount={0.06} />                                                    {/* 마무리, 한 번 */}
</EffectCanvas>
```

이 스택은 T2, 패스 2개이고 페이지 한도 8 중 6을 쓴다. 그리는 레이어는 마무리까지 모두 비용에 들어간다. 캔버스는 섹션 내용 뒤에 깔고(섹션에 `relative isolate`), 내용은 평범한 DOM으로 둔다. 제목, 글, 컨트롤을 캔버스 안에 그리지 않는다. `label`이 있는 캔버스는 보조 기술에 이미지이고, 없으면 장식이다. `pauseControl`은 건드리지 않는다. 스스로 5초 넘게 움직이는 캔버스에는 일시정지 버튼이 나온다.

스크롤로 이야기를 들려주는 페이지는 섹션마다 캔버스를 두지 않고, `ScrollScene` 하나에 sticky 무대와 캔버스 하나를 둔다(`<EffectCanvas>`의 `scene`이 `scroll` 바인딩에 진행도를 준다). 스크롤은 브라우저의 것을 그대로 쓴다. wheel이나 touch 핸들러, 스냅을 넣지 않는다. 키보드와 Tab은 그대로 동작하고, 감소된 모션에서는 장면이 각 단계를 최종 상태로 나열한다.

## 카탈로그에 없을 때

1. 룩 표에서 가장 가까운 스택을 만들고 필름스트립을 본다. 충분히 가까우면 여기서 끝낸다.
2. 룩을 생성기, 워프, 색 매핑, 마스크, 마무리, 인터랙션으로 나눈다. 카탈로그에 없는 칸만 새로 만든다.
3. 가장 가까운 효과를 복제해 출발한다: `pottery add effect <closest> --as <new-name>`. 그 칸의 기법 카드(디자인 시스템의 `effects/techniques/`. 위치는 `pottery info --json`의 `system.dir`)와 조각 레퍼런스(`effects/std/REFERENCE.md`)를 읽는다.
4. 표준 조각만으로 쓴다. GLSL이 부를 수 있는 것은 `uses`에 적은 조각뿐이다. 색은 props로 받고, 루프에는 상수 상한을 둔다. `reveal`을 선언한 generator는 컴파일러가 인트로를 적용하므로, GLSL에서 `c.reveal`을 읽거나 `finish_applyReveal`을 부르지 않는다(읽으면 컴파일 오류다). 인트로를 직접 배치하려면 `reveal: "none"`으로 선언한다. `c.dark`를 읽는 GLSL은 `themes`(`ink`나 `own`)를 선언해야 하고, `c.dark` 분기 없이 `themes`만 선언해도 오류다. 아이디어는 어디서든 읽되 코드는 직접 쓴다. React Bits, LYGIA, Shadertoy의 코드는 옮기지 않고, MIT나 Apache 출처에서 구조나 상수를 가져오면 파일에 출처를 적는다.
5. `pottery verify --effect <new-name>`을 돌린다. 컴파일 오류가 작성자 줄 번호로 나오고, 실측 등급이 선언한 등급과 나란히 나오고, 스토리마다 필름스트립이 나온다.
6. 등급을 넘으면 옥타브, 워프 단계, 루프 크기 순으로 줄인다. 그래도 넘을 때만 `T2`로 선언한다.
7. `effect.md`와 `effect.ko.md`를 쓴다. 분해 결과, 사용한 카드와 출처, 쓰지 않을 때를 적는다.

## 확인

`pottery verify`는 `immersive` 태그가 붙은 스토리마다 `.pottery/verify/<story>/filmstrip.png`와 `filmstrip.json`을 쓴다. 0초, 1.2초, 4초 지점과 스크롤 0, 0.25, 0.5, 0.75, 1 지점의 정지 프레임이 기본, 다크, 감소된 모션, 360px 터치 조건별로 들어 있다. 네 줄을 모두 읽는다.

- 모든 프레임에 그림이 있고(비었거나 단색인 프레임이 없다) 글의 대비가 통과한다. 캔버스 위의 글은 `text-over-effect`, 캔버스가 그린 글은 `text-in-effect`가 본다.
- 감소된 모션 줄에 내용이 다 있다. 애니메이션으로 들어오지 못해 빠진 것이 없다.
- 360px 터치 줄도 읽히고, 포인터로 움직이는 레이어는 볼 만한 상태로 멈춰 있다.
- `filmstrip.json`의 `passes`와 `tier`가 계획한 값이고, `effect-budget`, `effect-tier`, `effect-idle`, `context-loss`, `no-third-party`가 아무것도 보고하지 않는다.

## 마치기 전에

| 찾을 것 | 고치는 법 |
| --- | --- |
| 사람이 일하는 화면의 `<EffectCanvas`, `ScrollScene`, marketing 레시피 | 뺀다. 상태 변화 모션만 쓴다 (I1) |
| 뷰포트 하나에 캔버스 둘, 또는 T2 레이어 둘 | 주인공은 하나, 나머지는 받쳐 준다 (I2) |
| 레이어의 `opacity={0}`, 또는 범위를 좁히는 것도 아닌데 다른 레이어 안에 중첩한 레이어 | `visible={false}`, 형제로 평평하게 (I3) |
| 한 캔버스에 둘 이상이거나 다른 레이어 아래에 있는 `grain`, `vignette` | 맨 위에 한 번만 (I3) |
| 페이지의 레이어 등급 합이 8 초과, `data-passes`가 3 초과, 아무도 요청하지 않은 T3 | 맞을 때까지 레이어를 빼거나 바꾼다 (I4) |
| 캔버스 바로 위에 놓인 제목이나 본문 | 아래에 표면이나 표면 토큰 scrim을 깔고 `text-over-effect`를 통과시킨다 (I5) |
| 빛을 그리는데 카탈로그의 라이트 테마 칸이 `—`인 효과가 어느 한 테마에서 밝은 면 위에 있음 | 두 테마 모두 어두운 면으로 옮기거나, `ink`나 `own`인 효과를 쓴다 (I5) |
| 숨긴 채 시작하는 첫 화면의 글(`opacity-0`, 히어로 문구에 건 리빌) | 처음부터 보이게 한다 (I5) |
| `three`, `gsap`, `lenis`, `ogl`이나 셰이더 패키지의 import, `getContext("webgl` | 카탈로그, 또는 `defineEffect` (I6) |
| 레이어의 색 prop에 든 `#`, `rgb(`, `oklch(`, 포스터·마스크·이미지에 든 `http` | 토큰 변수, 로컬 파일 (I7) |
| `immersive` 태그가 붙은 스토리가 없음, 또는 마지막 수정 뒤에 필름스트립을 보지 않음 | 태그를 붙이고 `pottery verify`를 돌려 필름스트립을 읽는다 (I8) |
