# 컴포넌트 성숙도

컴포넌트마다 구현별 성숙도가 있다(`registry-item.json`의 `meta.maturity`). 제품이 설치한 시점의 성숙도는 lockfile에 남고, Drift는 거기서 읽는다.

아래 단계와 기준은 이미 운영 중인 시스템들의 방식을 따른다: GitHub Primer의 라이프사이클, GOV.UK의 experimental·stable 상태, Carbon의 컴포넌트 체크리스트, React Spectrum의 사전 출시 단계, USWDS와 VA.gov의 실사용 근거 규칙. 수치 기준은 Pottery가 정한 것이다.

## 단계

| 단계 | 제품 팀에 약속하는 것 | 표시 |
| --- | --- | --- |
| **experimental** | 아직 약속이 없다. API와 모양이 어느 릴리스에서든 바뀌거나 컴포넌트가 빠질 수 있다. 프로토타입이나, 위험을 받아들인 담당자가 있는 중요하지 않은 화면에만 쓴다. | Drift `experimental-usage`가 검사마다 한 번, 제품 코드가 import하는 experimental 항목을 모두 적어 경고한다. 대시보드에 주황 표시. |
| **beta** | 프로덕션에서 써도 된다. API 변경은 드물고, 마이그레이션 안내와 함께 나온다. | 대시보드에 파랑 표시. 디자인 리뷰가 기록되기 전에는 회색 "리뷰 대기" 표시가 함께 붙는다. Drift는 조용하다. |
| **stable** | 새 메이저 버전과 마이그레이션 안내(또는 codemod) 없이는 export와 props를 깨지 않는다. 문서와 접근성 검토가 끝났다. | 대시보드에 초록 표시. Drift는 조용하다. |
| **deprecated** | 제거될 예정이다. 대체 컴포넌트와 제거 날짜가 있다. | import마다 Drift `deprecated-usage` 경고. 대시보드에 빨강 표시. |

제품은 experimental import를 사유와 함께 인정할 수 있다: `// pottery-ignore drift experimental-usage: 파일럿 화면, 담당자가 위험 감수`.

## experimental → beta

(H) 표시가 없는 항목은 기계로 확인할 수 있다(M).

- **M** `registry-item.json`이 완전하고 정확하다: owner, exports, `i18n.ko`의 한국어 설명, 그리고 컴포넌트 소스가 쓰는 토큰을 모두 적은 `tokens` 목록. 토큰을 쓰지 않는 컴포넌트는 빈 목록(`[]`)이 맞다.
- **M** 영문 `spec.md`에 Usage, Variants, States, Accessibility와 `pottery-rules` 블록이 있는 Spacing을 작성한다.
- **M** 스토리 파일에 변형마다, 그리고 상태 절에 적은 상태마다(해당하면 disabled, focus-visible, error 포함) 스토리가 있다.
- **M** 컴포넌트 자체 소스에 Drift 위반이 없다: 하드코딩 값이나 임의값 클래스가 없다.
- **M** 자동 접근성 검사(axe)가 라이트·다크 모두에서 모든 스토리를 통과한다.
- **M** 상호작용 컴포넌트는 키보드 상호작용 테스트가 하나 이상 있다.
- **H** 디자인 리뷰: 구현이 spec과 맞는다.

### 확인 방법

디자인 시스템에서 `pottery maturity [이름…]`를 실행하면 컴포넌트마다 통과하지 못한 기계 기준을 보여 준다. beta나 stable로 표시된 컴포넌트가 기준에 못 미치거나, 효과·레시피가 자기 단계의 기준에 못 미칠 때만([아래](#효과와-레시피)) 종료 코드 1을 내고, CI가 이를 실행한다. UI 파일이 없는 라이브러리 항목(`utils`, `effects`, `motion-base`)은 대상이 아니다.

- 다섯 절은 `##` 제목으로 표시하고 간격 규칙은 Spacing 절 안에 둔다.
- **목록에 적은 변형과 상태**는 백틱으로 감싼 이름으로 시작하는 항목이다: ``- `disabled` — …``. 각 항목에는 이름을 PascalCase로 바꾼 스토리 export가 있어야 한다(`focus-visible` → `FocusVisible`). 항목에 ``→ `Sizes` ``처럼 스토리를 적으면 그 스토리를 쓴다. 비시각적 상태는 ``→ `unit:field.parse` ``처럼 등록한 단위 검사 ID를 참조할 수 있다. 변형과 시각·조작 상태에는 렌더링 검증을 유지한다. hover와 pressed는 정적인 스토리로 보여 줄 수 없는 포인터 상호작용이라, spec에서는 백틱 없이 서술한다.
- **토큰**: Drift가 소스에서 찾은 토큰은 모두 `meta.tokens`에 있어야 한다. 항목은 토큰 하나(`color.primary.default`), 그룹(`color.primary`는 `.default`, `.hover`를 포함), 또는 네임스페이스(`spacing.*`, 아무 spacing 토큰이나 prop으로 받는 레이아웃 원시 컴포넌트용)일 수 있다. 모든 항목은 토큰 세트에 있어야 한다. 실행 중에 만들어지는 클래스는 Drift가 보지 못하니 그 토큰은 직접 적는다.
- **Drift**는 `registry build`가 쓰는 것처럼 클래스 자리표시자를 채운 컴포넌트 소스에서 돌린다. 컴포넌트 안의 `raw-html`은 세지 않는다.
- **상호작용 컴포넌트**는 소스가 상호작용하는 Base UI 부품, cmdk, embla, react-day-picker, react-resizable-panels를 쓰거나, 네이티브 컨트롤이나 링크를 렌더하거나, 상호작용하는 디자인 시스템 컴포넌트를 import하는 경우다. `registry-item.json`의 `meta.interactive`가 이 추정을 덮어쓴다. 상호작용 컴포넌트는 키보드로 조작하는(`user.keyboard`, `user.tab`) `<name>.test.tsx`가 있어야 한다.
- **axe**는 디자인 시스템 테스트(`pnpm test`)에서 모든 스토리를 라이트·다크(`data-color-scheme`)로 렌더해 WCAG 2.x A·AA 규칙으로 검사한다. jsdom에는 레이아웃과 CSS 캐스케이드가 없어서 axe의 `color-contrast` 규칙은 끈다. 대비는 `pottery tokens build`가 두 색 구성표의 모든 토큰 쌍에 대해 검사하고, 컴포넌트별 토큰 쌍의 대비는 stable 기준에 있다.

### 디자인 리뷰 기록

리뷰어는 컴포넌트의 `registry-item.json`에 `meta.reviews.design`으로 디자인 리뷰를 기록한다:

```json
"meta": {
  "reviews": {
    "design": { "by": "@jane", "date": "2026-12-08", "notes": "spec과 맞다. compact 밀도에서 안쪽 여백이 빠듯해 보였지만 기본 밀도에서는 괜찮다." }
  }
}
```

- `by`는 리뷰어 핸들, `date`는 리뷰한 날(`YYYY-MM-DD`), `notes`(선택)는 확인한 것이나 넘어간 것이다. 리뷰어가 직접 채우고, 리뷰에서 나온 수정이 있으면 같은 풀 리퀘스트에 넣는다. 점검표는 [REVIEW.ko.md](REVIEW.ko.md)에 있다.
- `registry build`가 이 기록을 빌드된 항목(`meta.pottery.reviews`)과 레지스트리 인덱스로 옮긴다.
- 기록이 없는 beta·stable 컴포넌트는 **디자인 리뷰 대기**다. beta는 그대로 유지한다. CI가 붙잡는 것은 기계 기준이고, 리뷰 대기는 `pottery maturity`를 실패시키지 않는다. 명령은 요약 줄에 리뷰 대기 수를 세고, `--all`에서 하나하나 표시한다(`--format json`에서는 `reviewPending`). 대시보드는 성숙도 표시 옆에 "리뷰 대기"를 붙인다.
- 형식이 틀린 기록(`by`가 없거나 날짜가 `YYYY-MM-DD`가 아님)은 meta 기준에서 실패한다.
- 컴포넌트는 리뷰를 마친 뒤 올리는 것이 원칙이다. 기본 세트는 리뷰 전에 올렸기 때문에, 리뷰어가 기록할 때까지 모두 "리뷰 대기"로 보인다.

## beta → stable

- **M** 제품 두 곳 이상에서 쓴다(각 제품의 lockfile로 센다).
- **M** 레지스트리 릴리스 두 번 이상 또는 60일 이상 export와 props가 바뀌지 않았다.
- **M** 모든 스토리에 시각 회귀 기준 이미지가 있고, RTL 스토리와 320px 폭 스토리가 통과한다.
- **M** 컴포넌트가 쓰는 모든 토큰 쌍이 대비 기준을 통과한다.
- **H** 스크린 리더와 키보드 수동 점검(NVDA, VoiceOver)을 날짜와 함께 기록한다. 12개월이 지나면 만료된다.
- **H** API 리뷰.

점검이 만료됐거나 접근성 검사가 실패하는 stable 컴포넌트는 beta로 내려간다.

## 효과와 레시피

카탈로그 효과(`design-system/effects/<이름>/`)와 레시피(`design-system/recipes/<이름>/`)는 같은 단계를 쓰고 기준은 따로 있다. 스스로 움직이기 때문에 컴포넌트와 달리 experimental 기준을 갖추지 않으면 experimental도 될 수 없다. experimental 효과나 레시피가 그 기준에 못 미치면 `pottery maturity`가 실패한다. 위의 컴포넌트 기준은 적용하지 않는다. 기준은 모두 기계로 확인하고, 디자인 리뷰는 컴포넌트와 같은 방식으로 기록한다.

### experimental이 되려면

- **M** 명세 한 쌍: `effect.md`와 `effect.ko.md`, 또는 `recipe.md`와 `recipe.ko.md`.
- **M** 스토리 파일(항목의 `registry:example`, 없으면 `<이름>.stories.tsx`)에 `immersive` 태그가 붙은 스토리가 있다(기본 내보내기나 스토리에 `tags: ["immersive"]`). verify는 이 스토리에 효과 검사, 몰입형 조건, 필름스트립을 돌린다.
- **M** 동작 줄이기 스토리: `ReducedMotion`이라는 이름(또는 그 이름으로 끝나는) 내보내기가 있고 `data-motion="reduce"` 아래에서 렌더된다. 파일 안에서 `data-motion`을 `reduce`로 설정해야 한다(JSX 속성, 데코레이터, 펼침 객체 어디든).

### experimental → beta

- **M** 영문 명세의 `## When not to use` 또는 `## When not to use it`에 부적합한 동작과 대안을 설명한다.
- **M** 스크롤을 읽는 레시피는 `flow`에 `{ scroll: … }` 단계가 있는 스토리가 있다. 레시피 자신의 소스가 `ScrollScene`이나 `SceneLayer`, 스크롤·뷰 타임라인(`animation-timeline`, `view-timeline`, `scroll-timeline`), Motion의 `useScroll`·`useInView`·`whileInView`, `scroll` 이벤트, `scrollY`, 효과의 `scroll` 바인딩을 쓰면 스크롤을 읽는 것으로 본다. 모션 베이스에서 가져온 것은 세지 않는다. `usePlayback`은 멈추기만 한다.
- **M** 효과는 티어를 선언한다: `registry-item.json`의 `meta.effect.tier`가 `T0`–`T3` 중 하나이고, 효과 소스에서 `defineEffect`가 선언한 `tier:`가 모두 그 값과 같다. 효과가 실제로 그 티어에 맞는지는 여기서가 아니라 `pottery verify`(`effect-tier`)가 잰다.
- **H** 디자인 리뷰. 컴포넌트처럼 `meta.reviews.design`에 기록한다.

`pottery maturity --format json`은 이들을 `immersive` 아래에 보여 주고, 기준마다 요구되는 `level`을 적는다. `summary.immersive`가 이들을 세고, `summary.blocking`에 포함된다.

## 기본 레지스트리 현황

현재 Base UI 등록 정보 기준으로 UI 컴포넌트 100개 중 beta는 85개, experimental은 15개다. 별도로 집계하는 공용 모듈 중 `utils`는 stable, `motion-base`와 `effects`는 experimental이다.

이 수치는 선언된 API 성숙도를 나타낸다. 구현 개선 이력과 작업 우선순위는 [컴포넌트 현황](../docs/component-map.ko.md)에서 따로 관리한다. 저장소를 빌드한 뒤 `design-system` 폴더에서 `node ../packages/cli/dist/index.js maturity button`으로 개별 기준을 확인할 수 있다. 전체 현황이 필요한 경우에만 이름 자리에 `--all`을 넣는다.

## 과거 집계

아래 결과는 각 시점의 레지스트리, 검토 기준과 문서 언어를 반영한다. 현재 기본 컴포넌트 명세는 영문 `spec.md` 하나로 관리한다.

### 0.5.9 개발본 · 2026-12-14

등록 항목 103개 중 기계 검사 대상은 100개다. beta 86개는 디자인 검토 대기다. stable 1개는 utils다. 실험 단계 16개를 포함해 기존 등급을 유지한다. 아래는 당시의 집계다.

### 기본 세트 · 2026-12-08

컴포넌트 87개: beta 86개, stable 1개(`utils`). UI 컴포넌트는 모두 experimental → beta의 기계 기준을 통과하고(`pottery maturity`), 디자인 리뷰가 기록된 컴포넌트는 아직 없다:

| 기준 | 충족 |
| --- | --- |
| 레지스트리 메타, 소스를 모두 담은 토큰 목록 | 86 / 86 |
| 다섯 절을 갖춘 spec, 영어와 한국어 | 86 / 86 |
| 적어 둔 변형과 상태마다 스토리 | 86 / 86 (스토리 246개) |
| 컴포넌트 자체 소스에 Drift 위반 없음 | 86 / 86 |
| 모든 스토리의 axe, 라이트·다크 | 492 / 492 검사 |
| 상호작용 컴포넌트의 키보드 테스트 | 50 / 50 |
| 디자인 리뷰 기록(`meta.reviews.design`) | 0 / 86 |

86개 모두 디자인 리뷰 대기다. 75개는 기준을 추가한 풀 리퀘스트에서 리뷰 없이 올렸고, spec을 쓰며 찾은 리뷰 메모는 그 풀 리퀘스트에 적었다. 나머지 11개는 기준이 생기기 전부터 beta였고, 이들도 리뷰 기록이 없다. `pottery maturity --all`로 목록을 볼 수 있다. stable 기준을 거친 컴포넌트는 아직 없다.
