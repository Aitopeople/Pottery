# 컴포넌트 성숙도

컴포넌트마다 구현별 성숙도가 있다(`registry-item.json`의 `meta.maturity`). 제품이 설치한 시점의 성숙도는 lockfile에 남고, Drift는 거기서 읽는다.

아래 단계와 기준은 이미 운영 중인 시스템들의 방식을 따른다: GitHub Primer의 라이프사이클, GOV.UK의 experimental·stable 상태, Carbon의 컴포넌트 체크리스트, React Spectrum의 사전 출시 단계, USWDS와 VA.gov의 실사용 근거 규칙. 수치 기준은 Pottery가 정한 것이다.

## 단계

| 단계 | 제품 팀에 약속하는 것 | 표시 |
| --- | --- | --- |
| **experimental** | 아직 약속이 없다. API와 모양이 어느 릴리스에서든 바뀌거나 컴포넌트가 빠질 수 있다. 프로토타입이나, 위험을 받아들인 담당자가 있는 중요하지 않은 화면에만 쓴다. | 제품 코드의 import마다 Drift `experimental-usage` 경고. 대시보드에 주황 표시. |
| **beta** | 프로덕션에서 써도 된다. API 변경은 드물고, 마이그레이션 안내와 함께 나온다. | 대시보드에 파랑 표시. Drift는 조용하다. |
| **stable** | 새 메이저 버전과 마이그레이션 안내(또는 codemod) 없이는 export와 props를 깨지 않는다. 문서와 접근성 검토가 끝났다. | 대시보드에 초록 표시. Drift는 조용하다. |
| **deprecated** | 제거될 예정이다. 대체 컴포넌트와 제거 날짜가 있다. | import마다 Drift `deprecated-usage` 경고. 대시보드에 빨강 표시. |

제품은 experimental import를 사유와 함께 인정할 수 있다: `// pottery-ignore drift experimental-usage: 파일럿 화면, 담당자가 위험 감수`.

## experimental → beta

(H) 표시가 없는 항목은 기계로 확인할 수 있다(M).

- **M** `registry-item.json`이 완전하고 정확하다: owner, exports, `i18n.ko`의 한국어 설명, 그리고 컴포넌트 소스가 쓰는 토큰을 모두 적은 `tokens` 목록. 토큰을 쓰지 않는 컴포넌트는 빈 목록(`[]`)이 맞다.
- **M** `spec.md`와 `spec.ko.md` 둘 다 다음 절이 있다: **사용**(언제 쓰고 언제 쓰지 않는지), **변형**, **상태**, **접근성**(키보드, 역할, 포커스), `pottery-rules` 블록이 있는 **간격**.
- **M** 스토리 파일에 변형마다, 그리고 상태 절에 적은 상태마다(해당하면 disabled, focus-visible, error 포함) 스토리가 있다.
- **M** 컴포넌트 자체 소스에 Drift 위반이 없다: 하드코딩 값이나 임의값 클래스가 없다.
- **M** 자동 접근성 검사(axe)가 라이트·다크 모두에서 모든 스토리를 통과한다.
- **M** 상호작용 컴포넌트는 키보드 상호작용 테스트가 하나 이상 있다.
- **H** 디자인 리뷰: 구현이 spec과 맞는다.

### 확인 방법

디자인 시스템에서 `pottery maturity [이름…]`를 실행하면 컴포넌트마다 통과하지 못한 기계 기준을 보여 준다. beta나 stable로 표시된 컴포넌트가 기준에 못 미칠 때만 종료 코드 1을 내고, CI가 이를 실행한다. UI 파일이 없는 라이브러리 항목(`utils`)은 대상이 아니다.

- **spec 절**은 `##` 제목이다. `spec.md`는 `Usage`, `Variants`, `States`, `Accessibility`, `Spacing`, `spec.ko.md`는 `사용`, `변형`, `상태`, `접근성`, `간격`. `pottery-rules` 블록은 간격 절 안에 둔다.
- **목록에 적은 변형과 상태**는 백틱으로 감싼 이름으로 시작하는 항목이다: ``- `disabled` — …``. 각 항목에는 이름을 PascalCase로 바꾼 스토리 export가 있어야 한다(`focus-visible` → `FocusVisible`). 항목에 ``→ `Sizes` ``처럼 스토리를 적으면 그 스토리를 쓴다. 두 언어가 같은 이름을 적어야 한다. hover와 pressed는 정적인 스토리로 보여 줄 수 없는 포인터 상호작용이라, spec에서는 백틱 없이 서술한다.
- **토큰**: Drift가 소스에서 찾은 토큰은 모두 `meta.tokens`에 있어야 한다. 항목은 토큰 하나(`color.primary.default`), 그룹(`color.primary`는 `.default`, `.hover`를 포함), 또는 네임스페이스(`spacing.*`, 아무 spacing 토큰이나 prop으로 받는 레이아웃 원시 컴포넌트용)일 수 있다. 모든 항목은 토큰 세트에 있어야 한다. 실행 중에 만들어지는 클래스는 Drift가 보지 못하니 그 토큰은 직접 적는다.
- **Drift**는 `registry build`가 쓰는 것처럼 클래스 자리표시자를 채운 컴포넌트 소스에서 돌린다. 컴포넌트 안의 `raw-html`은 세지 않는다.
- **상호작용 컴포넌트**는 소스가 상호작용하는 Base UI 부품, cmdk, embla, react-day-picker, react-resizable-panels를 쓰거나, 네이티브 컨트롤이나 링크를 렌더하거나, 상호작용하는 디자인 시스템 컴포넌트를 import하는 경우다. `registry-item.json`의 `meta.interactive`가 이 추정을 덮어쓴다. 상호작용 컴포넌트는 키보드로 조작하는(`user.keyboard`, `user.tab`) `<name>.test.tsx`가 있어야 한다.
- **axe**는 디자인 시스템 테스트(`pnpm test`)에서 모든 스토리를 라이트·다크(`data-color-scheme`)로 렌더해 WCAG 2.x A·AA 규칙으로 검사한다. jsdom에는 레이아웃과 CSS 캐스케이드가 없어서 axe의 `color-contrast` 규칙은 끈다. 대비는 `pottery tokens build`가 두 색 구성표의 모든 토큰 쌍에 대해 검사하고, 컴포넌트별 토큰 쌍의 대비는 stable 기준에 있다.

## beta → stable

- **M** 제품 두 곳 이상에서 쓴다(각 제품의 lockfile로 센다).
- **M** 레지스트리 릴리스 두 번 이상 또는 60일 이상 export와 props가 바뀌지 않았다.
- **M** 모든 스토리에 시각 회귀 기준 이미지가 있고, RTL 스토리와 320px 폭 스토리가 통과한다.
- **M** 컴포넌트가 쓰는 모든 토큰 쌍이 대비 기준을 통과한다.
- **H** 스크린 리더와 키보드 수동 점검(NVDA, VoiceOver)을 날짜와 함께 기록한다. 12개월이 지나면 만료된다.
- **H** API 리뷰.

점검이 만료됐거나 접근성 검사가 실패하는 stable 컴포넌트는 beta로 내려간다.

## 기본 세트 현황 (2026-12-08)

컴포넌트 87개: beta 86개, stable 1개(`utils`). UI 컴포넌트는 모두 experimental → beta의 기계 기준을 통과한다(`pottery maturity`):

| 기준 | 충족 |
| --- | --- |
| 레지스트리 메타, 소스를 모두 담은 토큰 목록 | 86 / 86 |
| 다섯 절을 갖춘 spec, 영어와 한국어 | 86 / 86 |
| 적어 둔 변형과 상태마다 스토리 | 86 / 86 (스토리 246개) |
| 컴포넌트 자체 소스에 Drift 위반 없음 | 86 / 86 |
| 모든 스토리의 axe, 라이트·다크 | 492 / 492 검사 |
| 상호작용 컴포넌트의 키보드 테스트 | 50 / 50 |

이번에 올린 75개는 아직 사람의 디자인 리뷰(구현이 spec과 맞는지)가 남아 있다. spec을 쓰며 찾은 리뷰 메모는 이들을 올린 풀 리퀘스트에 적었다. stable 기준을 거친 컴포넌트는 아직 없다.
