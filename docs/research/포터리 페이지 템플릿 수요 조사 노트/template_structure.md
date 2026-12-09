# 페이지 템플릿/패턴의 구조: 변형, 슬롯, 프레임 대 콘텐츠, 락인 회피

조사일: 2026-12-09. 도구 호출 약 19회. 1차 출처(공식 문서, 리포지토리, 공식 커뮤니티)를 우선했고, Astryx 일부와 Thesys는 2차·벤더 출처에 의존한다(각 항목에 표시).

## Q1. 각 시스템은 페이지 수준 패턴을 어떻게 정의하고 패키징하는가 (Polaris, Primer, Carbon, Atlassian, Material 3, Ant Design Pro, Refine/React-Admin, shadcn, Tailwind Plus, Astryx, Vercel)

### Takeaway
두 갈래가 보인다. (a) **레이아웃 프리미티브를 컴포넌트로 고정**하는 방식: Primer `PageLayout`, Material 3 `ListDetailPaneScaffold`, Astryx `Layout`이 영역(slot)·간격·폭을 prop으로 노출하고 내용은 비워 둔다. (b) **완성된 페이지를 코드로 복사**하는 방식: Astryx `template`, shadcn `registry:block`/`registry:page`, Shopify App Home templates. 가장 최근 사례인 Astryx는 둘을 결합했다. 템플릿은 "content-only"이고 루트가 반드시 `Layout` 프리미티브여서, 복사된 코드 안에 프레임이 컴포넌트 prop으로 남는다. 앱 크롬(전역 내비)은 템플릿에서 뺀다.

### Cited Findings

**Meta Astryx (2026 공개 베타, MIT)**
- 템플릿은 두 종류다. page template은 라우트를 스캐폴드하려고 복사하는 전체 페이지 레이아웃(`packages/cli/assets/templates/pages/<slug>/page.tsx` + `template.doc.mjs`)이고, block template은 기존 페이지에 넣는 작은 패턴(`<Name>.tsx` + `<Name>.doc.mjs`)이다 — [Astryx Wiki: Contributing Templates](https://github.com/meta/astryx/wiki/Contributing-Templates)
- 메타데이터: page는 `type:'page'`, `name`, `description`, `isReady`. block은 추가로 `aspectRatio`, `componentsUsed`(관련 블록 교차 참조용)를 둔다. `TemplateDoc`은 `type`으로 구분되는 discriminated union이다 — [Wiki](https://github.com/meta/astryx/wiki/Contributing-Templates); [PR #1393](https://github.com/meta/astryx/pull/1393)
- PR #1393은 `.doc.mjs`에 흩어져 있던 컴포넌트 예제 330개를 독립 블록 파일로 옮겼다(74개 컴포넌트). 기존 page template은 22개였다. CLI에 `template --list --type page|block`, `template <name> --skeleton`, `--json` 출력이 추가됐고, `component <Name>` 출력 끝에 관련 블록이 나열된다 — [PR #1393](https://github.com/meta/astryx/pull/1393)
- 프레임/콘텐츠 규칙: page template은 content-only이고 루트는 반드시 `Layout`(단일 카드 페이지는 `Center`)이다. raw `<div>` 루트는 금지한다. 위키 원문은 "Don't paint a background or claim the viewport in the template — that's the host shell's job." `AppShell`은 `Shell -` 카테고리 템플릿에서만 쓴다 — [Wiki](https://github.com/meta/astryx/wiki/Contributing-Templates)
- 슬롯 배치 규칙: 페이지 제목은 `LayoutHeader`, 페이지 내부 섹션 내비는 `start` 슬롯의 `LayoutPanel`에 둔다. 앱형 페이지는 `height="fill"`(내부 스크롤), 문서형 페이지는 `height="auto"`. 패딩은 `LayoutContent`의 `padding` prop으로 지정한다(대시보드·테이블 0, 폼 4). 반응형 그리드는 media query 대신 `Grid minChildWidth`를 쓰고, 스타일은 커스텀 CSS가 아니라 컴포넌트 prop(`gap`, `padding`, `variant`)으로 준다 — [Wiki](https://github.com/meta/astryx/wiki/Contributing-Templates)
- Core README: "Start with a template rather than composing from scratch." 템플릿은 "compose `Layout` with header, content, and panel slots"이고 "Wrap them in your own app chrome (`AppShell`, `TopNav`, `SideNav`)"로 전역 내비를 붙인다. `astryx template settings --skeleton`은 "layout skeleton with spatial annotations"를 출력한다 — [Astryx core README](https://github.com/meta/astryx/blob/main/packages/core/README.md)
- 슬러그는 데이터가 아니라 패턴 이름으로 짓는다(예: `data-table`). 도메인 어휘는 `category`와 `description`에 넣는다 — [Wiki](https://github.com/meta/astryx/wiki/Contributing-Templates)
- 템플릿 수는 버전마다 다르게 보고된다: 52개, 57개(v0 번들, 0.7.0 고정), 58개(0.7.16) — [lucadidomenico.studio](https://lucadidomenico.studio/en/blog/astryx-meta-design-system-claude-code); 검색 결과 요약상 [cixzhang/astryx-v0-bundle](https://github.com/cixzhang/astryx-v0-bundle), [hyscaler](https://hyscaler.com/insights/astryx-design-system/) (2차 출처)

**GitHub Primer — PageLayout**
- PageLayout은 "defines the header, main, pane, and footer areas of a page." 영역은 Header(banner landmark), Content(main), Pane(콘텐츠 옆), Sidebar(헤더·콘텐츠·푸터 전체 높이에 걸침), Footer(contentinfo)다 — [Primer PageLayout](https://primer.style/product/components/page-layout/)
- 프레임은 prop으로 노출된다. 루트에 `padding`(none/condensed/normal), `rowGap`/`columnGap`, `containerWidth`(full/medium/large/xlarge)가 있고, 영역마다 `padding`, `divider`, `hidden`이 있다. Pane/Sidebar는 `width`(small/medium/large 또는 `{min,max,default}`), `resizable`, `sticky`, `position`, `widthStorageKey`를 받는다 — [Primer](https://primer.style/product/components/page-layout/)
- 반응형: `hidden`, `divider`, `position`은 `narrow`/`regular`/`wide` 브레이크포인트 객체를 받는다. Sidebar `responsiveVariant="fullscreen"`은 768px 미만에서 오버레이가 된다. `dividerWhenNarrow`는 폐기됐고 반응형 `divider`로 대체됐다 — [Primer](https://primer.style/product/components/page-layout/)
- 문서에는 "intended for full PageLayouts" 외에 언제 쓰지 말아야 하는지에 대한 지침이 없다 — [Primer](https://primer.style/product/components/page-layout/)

**Shopify Polaris → Polaris Web Components / App Home patterns**
- Polaris React는 폐기됐다. 2025-10-01 Polaris Web Components가 출시됐고, React 리포는 참고용으로만 남아 업데이트가 없다 — [Shopify migration guide](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react); [Polaris README](https://raw.githubusercontent.com/Shopify/polaris/HEAD/README.md) (검색 요약 기준)
- 구 Polaris의 "Resource index layout" 패턴 문서는 아직 남아 있다(단일 컬럼, 위에서 아래로 이어지는 작업 위계) — [Polaris patterns](https://polaris-react.shopify.com/patterns/resource-index-layout); [Resource details layout](https://polaris.shopify.com/patterns/resource-details-layout)
- 새 App Home은 패턴을 **Templates**(전체 페이지 4개: Homepage, Index, Details, Settings)와 **Compositions**(작은 묶음 10개: Index table, Resource list, Setup guide, Metrics card 등)로 나눈다. 템플릿 소개 문구는 "Use one as your starting point so your app feels familiar in Shopify admin"이고, "satisfying Built for Shopify requirements out of the box"를 내세운다 — [App Home patterns](https://shopify.dev/docs/api/app-home/patterns/index)
- 매핑: `Page`→`s-page`, `Grid`→`s-grid`, `Card`→`s-section` 또는 app card 패턴, Frame의 내비 책임→`s-app-nav`, contextual save bar→save bar API — [migration guide](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react)
- ResourceList 마이그레이션 가이드: "Polaris web components don't have a component that owns all of the behavior in Polaris React ResourceList." 즉 거대 컴포넌트를 쪼개 패턴(조합)으로 대체했다 — [Resource list migration](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react/resource-list)

**IBM Carbon**
- Carbon은 사이트 내비게이션에서 Empty states를 Components와 별개인 *Patterns* 아래에 둔다. 패턴 페이지는 Button, Data table, Tile 같은 컴포넌트에 링크한다(패턴과 컴포넌트를 구분하는 명시적 정의는 페이지에 없다) — [Carbon empty states](https://carbondesignsystem.com/patterns/empty-states-pattern/)

**Material 3 canonical layouts**
- 정규 레이아웃은 list-detail, supporting pane, feed 세 가지다. 창 크기 클래스는 compact(<600dp), medium(≥600dp), expanded(≥840dp) — [Android canonical layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)
- 구현은 `ListDetailPaneScaffold`, `SupportingPaneScaffold` 같은 scaffold 컴포넌트가 맡고, 창 크기에 따른 pane 표시/숨김과 pane 간 내비게이션을 자동 처리한다. supporting pane은 expanded에서 70/30, compact에서는 아래쪽 배치나 bottom sheet로 바뀐다 — [Android](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)
- m3.material.io의 canonical layouts 페이지는 이번 조사에서 404였다. 위 내용은 Android 개발자 문서 기준이다.

**Ant Design ProComponents (ProLayout/ProTable)**
- ProTable은 네트워크 요청과 테이블 포맷팅을 추상화하고, 검색 폼을 컬럼 설정(config)에서 자동 생성한다 — [ProTable docs (Mintlify mirror)](https://www.mintlify.com/ant-design/pro-components/components/pro-table)
- 리포 README의 "Considerations and Limitations"는 코드베이스 크기가 개발 민첩성과 장기 유지보수에 부담이 될 수 있다고 경고한다(fork 리포 기준) — [crazyair/pro-components](https://github.com/crazyair/pro-components)

**Refine (headless, resource 기반)**
- Refine은 headless로 설계됐고 Ant Design, MUI, Mantine, Chakra 통합을 별도로 제공한다. `useTable`은 sorter/filter/pagination 상태에 따라 데이터를 가져올 뿐 UI는 사용자가 그린다 — [Refine useTable](https://refine.dev/docs/core/hooks/useTable); [Refine headless](https://www.mintlify.com/refinedev/refine/ui/headless)
- Inferencer는 리소스 데이터 구조에서 CRUD 뷰 코드를 자동 생성한다(`@refinedev/inferencer/headless`). 생성된 코드를 출발점으로 삼아 고쳐 쓰는 방식이다 — [Refine Inferencer](https://refine.dev/docs/core/components/inferencer)

**shadcn/ui registry**
- 아이템 타입에 `registry:block`("complex components with multiple files"), `registry:page`("pages or file-based routes"), `registry:component`, `registry:ui`, `registry:file`, `registry:base`(디자인 시스템 전체) 등이 있다. `registry:page`와 `registry:file`은 `target` 경로가 필수다. `registryDependencies`는 다른 아이템 주소를 가리키고, `docs` 필드는 CLI 설치 시 메시지를 띄운다. `meta`는 임의 key/value를 받는다 — [shadcn registry-item.json](https://ui.shadcn.com/docs/registry/registry-item-json)
- 재현성: "If a GitHub dependency should be reproducible, pin that dependency to its own tag or full commit SHA." "Refs are not inherited across dependencies." — [shadcn](https://ui.shadcn.com/docs/registry/registry-item-json)

### Inferences
- 성숙한 시스템은 "페이지 템플릿"을 단일 거대 컴포넌트로 두지 않는다. **프레임 프리미티브(prop으로 제어)**, **조합 단위(composition/block)**, **완성 예시(template/page)** 세 층으로 나눈다. Shopify(Templates vs Compositions), Astryx(page vs block), shadcn(block vs page vs component)이 모두 이 구조다.
- Astryx의 "루트는 `Layout`이어야 한다" 규칙은 복사 후에도 프레임을 컴포넌트 prop으로 남겨 두는 장치다. 사용자가 내용을 모두 바꿔도 패딩·간격·영역 구조는 시스템 컴포넌트에 묶여 있어 일관성이 유지되고 업그레이드도 따라온다. Pottery의 `PageShell`도 같은 역할을 할 수 있다.
- 앱 크롬(전역 내비, 배경, 뷰포트 점유)을 템플릿에서 빼는 것은 Astryx와 Shopify(`s-app-nav`를 앱 셸로 분리)의 공통점이다. 템플릿을 여러 앱에 겹쳐 쓸 수 있게 하는 핵심 장치로 보인다.

### Gaps
- **Atlassian 페이지 레이아웃**: `@atlaskit/page-layout`이 새 navigation system으로 대체되는 중이라는 인상이 있으나 이번 조사에서 1차 출처를 확인하지 못했다.
- **Carbon for IBM.com 템플릿**: 조사하지 못했다.
- **React-Admin**: 이번 조사에서 다루지 못했다(`<Resource list edit show>` 구조는 확인 필요).
- **Tailwind Plus, Vercel templates**: 출처를 확보하지 못했다. 둘 다 복사/클론 후 업데이트 경로가 없는 것으로 알려져 있으나 미검증이다.
- **Ant Design Pro**: ProLayout의 config 기반(route→menu 자동 생성) 구조를 공식 문서로 확인하지 못했다. 미러 문서만 확인했다.

## Q2. 복사형 코드 템플릿 vs config 기반 페이지 컴포넌트 vs headless/resource 프레임워크의 트레이드오프 (적응성, 업그레이드, 락인, 복사 후 업데이트)

### Takeaway
config 기반(ProTable)은 빠르지만 설정 모델 밖의 요구에서 막힌다. 패키지 컴포넌트는 업데이트가 자동이지만 벤더 방향 전환에 통째로 묶인다(Polaris React 폐기). 복사형은 적응성이 최대인 대신 업데이트 경로가 약하다. 그래서 diff 도구, 소스 주석, 최소 수정 원칙으로 이를 보완한다. Astryx는 복사형에 `upgrade --apply` 코드모드와 `swizzle`(이젝트)을 붙이고, 프레임을 패키지 컴포넌트로 남겨 업그레이드 표면을 줄였다.

### Cited Findings
- **패키지 락인 실패 사례 (Shopify)**: 2025-10-07 개발자가 새 앱 템플릿에서 Polaris React가 빠졌다고 불만을 제기했다. web components는 커스터마이징 옵션이 적고(예: Text에 size 없음) EmptyState가 없다는 내용이다. Shopify 직원은 EmptyState를 기존 컴포넌트로 직접 만들라고 안내했고, 2025-10-14에는 "the standard going forward will be Web Components"라며 React 템플릿 계획이 없다고 답했다 — [Shopify community thread](https://community.shopify.dev/t/why-remove-polaris-react-components-from-app-template/23590)
- 마이그레이션 가이드는 남은 라우트가 필요로 하면 `@shopify/polaris`를 당분간 유지해도 된다고 하며 점진 이전을 허용한다. React로 web components를 렌더링하면 controlled field에 React 19가 필요하다 — [migration guide](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react)
- **config 기반의 한계**: 테이블 설정 모델은 커스텀 필터, 커스텀 헤더, 컬럼 간 상호작용 같은 요구를 만나면 콜백을 덮어쓰거나 DOM을 주입하는 쪽으로 개발자를 민다는 비판이 있다(Vue 일반론이며 ProComponents 직접 리뷰는 아님) — [DEV: composition vs options API](https://dev.to/vincesanity/component-composition-vs-options-api-why-flexibility-always-wins-27fa)
- **복사형의 업데이트 문제**: 복사된 컴포넌트에는 버전도 changelog도 없어 "stays as good as the day you installed it." 권장 방법은 다음과 같다. 임시 디렉터리에 최신 upstream을 설치해 diff한다. 커밋 후 덮어쓰고 수정을 재적용한다. 수정한 파일 상단에 무엇을 왜 바꿨는지 주석을 단다("the single highest-value habit"). 소스 URL을 기록한다. 수정은 최소로 해서 upstream에서 다시 도출할 수 있게 둔다. 반대로 "heavy rewrites become yours permanently" — [21st.dev](https://21st.dev/blog/keeping-copied-components-updated)
- shadcn CLI는 `diff`(또는 `add --diff`)로 로컬과 레지스트리 소스를 비교하고 `add --overwrite`로 덮어쓴다. 출처마다 명령 형태가 다르고, 다중 파일 block에서 diff가 어떻게 동작하는지 확인한 출처는 없다 — [Vercel Academy](https://vercel.com/academy/shadcn-ui/updating-and-maintaining-components); [shadcnstudio](https://shadcnstudio.com/blog/how-to-update-shadcn-ui/)
- **Astryx 하이브리드**: `astryx swizzle <Name>`은 컴포넌트 소스를 "for customization" 목적으로 이젝트하고, `astryx upgrade --apply`는 버전 간 코드모드를 실행한다. CLI는 Core와 같은 버전을 쓰도록 고정을 요구한다(`-E`) — [Astryx core README](https://github.com/meta/astryx/blob/main/packages/core/README.md)
- **headless의 적응성**: Refine은 UI 없이 데이터·상태 훅만 제공해 "unlimited styling"을 내세우고, Inferencer가 만든 코드를 출발점으로 쓰게 한다 — [Refine Inferencer](https://refine.dev/docs/core/components/inferencer); [Refine headless](https://www.mintlify.com/refinedev/refine/ui/headless)

### Inferences
- 복사형 템플릿의 업그레이드 부담은 **복사되는 코드 중 시스템 소유 부분을 얼마나 줄이느냐**로 관리할 수 있다. 프레임(PageShell/Layout)과 상태 컴포넌트(EmptyState 등)는 import되는 컴포넌트로 남기고, 복사되는 것은 조합(어떤 컴포넌트를 어떤 슬롯에 넣는가)과 목업 데이터로 한정하는 방식이다. 그러면 diff 대상이 작아지고, 프레임 개선은 컴포넌트 업데이트로 전파된다.
- Shopify 사례는 "패키지 = 업데이트가 쉽다"가 곧 "패키지 = 안전하다"는 뜻이 아님을 보여준다. 벤더가 방향을 바꾸면 패키지 사용자는 통째로 마이그레이션해야 하고, EmptyState처럼 빠진 조각은 결국 직접 복사해 만들게 된다.
- 21st.dev의 "파일 상단 변경 주석" 습관은 레지스트리 메타데이터(소스 URL, 버전, 원본 해시)를 파일 헤더에 자동으로 박아 두는 기능으로 제품화할 수 있다. 에이전트도 그 주석을 읽고 diff 범위를 판단할 수 있다.

### Gaps
- shadcn `diff`가 `registry:block`/`registry:page`의 다중 파일과 `target` 경로를 어떻게 다루는지 확인하지 못했다.
- ProLayout/ProTable 사용자 불만을 1차 이슈 스레드에서 확인하지 못했다(검색 결과가 대부분 문서 미러였다).
- Tailwind Plus와 Vercel 템플릿의 업데이트 방식은 출처가 없다.

## Q3. 템플릿에 상태(empty, loading, error, 권한 없음, partial)를 어떻게 담는가, 그리고 "언제 쓰지 말라"를 어떻게 문서화하는가

### Takeaway
상태를 가장 체계적으로 다루는 쪽은 Carbon의 **패턴 문서**다. 다만 이는 가이드라인이지 템플릿 코드가 아니다. 조사한 페이지 템플릿 시스템(Astryx 위키, Shopify App Home patterns, Primer PageLayout) 중 어느 것도 템플릿 단위로 상태를 명세하거나 "쓰지 말아야 할 때"를 문서화하지 않았다. 이 부분은 업계 공백이다.

### Cited Findings
- Carbon 빈 상태 유형: No data(첫 사용), User action(검색 결과 없음, 처리 완료), Error management(하위 사례로 permissions issues, systems issues, configuration required, action not supported). 권한 없음은 독립 유형이 아니라 에러 관리의 하위 사례다 — [Carbon empty states](https://carbondesignsystem.com/patterns/empty-states-pattern/)
- Carbon anatomy: 선택적 이미지, 제목, 본문(다음 행동, 비어 있는 이유, 행동했을 때의 이점), 주 행동, 선택적 보조 CTA — [Carbon](https://carbondesignsystem.com/patterns/empty-states-pattern/)
- Carbon 구조 지침: 빈 상태는 원래 보여야 할 요소를 **대체**한다(테이블과 헤더 포함). 스크린리더가 빈 구조를 읽지 않게 하려는 것이다. 여러 빈 상태가 동시에 보일 수 있으면 tertiary 버튼을 쓴다 — [Carbon](https://carbondesignsystem.com/patterns/empty-states-pattern/)
- Carbon "언제 하지 말 것": 주의가 필요 없는 상황(예: 설정했지만 아직 발생하지 않은 알림)에는 보조 텍스트가 필요 없을 수 있다. 한 상태에 여러 옵션 넣기, 제품 전문용어, 다른 영역 이야기, 막다른 길은 피한다 — [Carbon](https://carbondesignsystem.com/patterns/empty-states-pattern/)
- Astryx 템플릿 기여 위키는 empty/loading/error 상태를 다루지 않는다. `Skeleton`은 `Shell -` 예시에만 등장한다 — [Astryx Wiki](https://github.com/meta/astryx/wiki/Contributing-Templates)
- Shopify App Home patterns 페이지도 empty/loading/error와 사용 금지 상황을 언급하지 않는다 — [App Home patterns](https://shopify.dev/docs/api/app-home/patterns/index). Polaris web components에는 EmptyState 컴포넌트가 없어 직접 만들라는 안내를 받았다 — [community thread](https://community.shopify.dev/t/why-remove-polaris-react-components-from-app-template/23590)
- Primer PageLayout도 "언제 쓰지 말 것" 지침이 없다 — [Primer](https://primer.style/product/components/page-layout/)
- Astryx는 템플릿 품질을 100점 루브릭으로 채점하고 B(75점) 이상을 요구한다. 진행 중인 템플릿은 `isReady:false`로 표시한다 — [Astryx Wiki](https://github.com/meta/astryx/wiki/Contributing-Templates)

### Inferences
- 템플릿 메타데이터(`*.doc.mjs`나 registry `meta`)에 `states: [empty, loading, error, forbidden, partial]` 목록과 각 상태의 렌더링 위치(Carbon처럼 "원래 요소를 대체")를 명시하면 차별점이 된다. 지금 어떤 주요 시스템도 템플릿 수준에서 이를 하지 않는다.
- Astryx의 채점 루브릭은 상태 커버리지 같은 체크 항목을 기계적으로 검증하는 자리로 확장할 수 있다. Pottery의 `review`/`states` 스킬이 같은 역할을 맡을 수 있다.
- "when not to use"는 템플릿 문서에 `avoidWhen`/`useInstead` 필드로 넣는 편이 좋다. Astryx 위키에 따르면 retrieval 성능에 가장 큰 영향을 주는 필드가 `description`이므로, 부정 조건도 검색·선택 단계에서 쓰이게 하는 것이 타당하다.

### Gaps
- Carbon에 별도 Error states/Loading 패턴 페이지가 있는지는 확인하지 못했다(빈 상태 페이지는 Error states를 관련 패턴으로 링크한다).
- Polaris 구 패턴 문서의 상태/금지 지침, Atlassian의 상태 처리 방식은 조사하지 못했다.
- 템플릿 수준에서 권한 없음이나 partial(일부 데이터 실패) 상태를 다루는 1차 사례는 찾지 못했다.

## Q4. AI 지향 시스템은 에이전트용 템플릿을 어떻게 구조화하고, 에이전트가 템플릿에 과적합하지 않게 하는가 (Astryx, v0/shadcn registry, OpenUI/Thesys)

### Takeaway
Astryx가 가장 구체적이다. `astryx build "<idea>"`가 프롬프트에 맞는 템플릿·블록·컴포넌트를 순위 매겨 돌려주고, `--skeleton`이 공간 주석이 달린 뼈대를 출력하며, `init`이 AGENTS.md/CLAUDE.md에 가이드를 쓴다. 에이전트 스킬은 "템플릿에서 시작하고 구조와 간격은 유지하라"고 지시한다. 과적합 방지는 명시적 장치보다 구조적 장치로 처리한다. 슬러그를 데이터가 아닌 패턴 이름으로 짓고, 템플릿을 content-only로 두고, `doctor`로 검사한다. 과적합에 대한 정량 증거는 찾지 못했다.

### Cited Findings
- `npx @astryxdesign/cli build "<what you are building>"`는 "the template, blocks and components to start from"을 반환한다. CLI는 소스 파일에 없는 "page templates, blocks and checks"까지 안다. `doctor --built .`는 "checks the setup and the code you wrote" — [Astryx core README](https://github.com/meta/astryx/blob/main/packages/core/README.md)
- `init`은 Astryx 가이드를 `AGENTS.md`나 `CLAUDE.md`에 저장한다. 목적은 "so any agent working in the project builds with Astryx instead of guessing"이고, 지시는 "Read it before you write UI." — [Astryx core README](https://github.com/meta/astryx/blob/main/packages/core/README.md)
- `astryx build`는 슬러그, `category`, `description`으로 템플릿 순위를 매긴다. 위키에 따르면 `description`이 빠지면 retrieval이 측정 가능하게 나빠진다 — [Astryx Wiki](https://github.com/meta/astryx/wiki/Contributing-Templates)
- Meta가 공개한 Claude Code 스킬 파일은 에이전트가 "always starts from a page template, never from scratch"하고, `astryx template`으로 페이지를 만든 뒤 "keeps its structure and spacing"하라고 지시한다. 전달 전에는 하드코딩한 색·크기를 디자인 시스템 컴포넌트와 값으로 바꾼다 — [lucadidomenico.studio](https://lucadidomenico.studio/en/blog/astryx-meta-design-system-claude-code) (2차 출처가 스킬 파일을 인용)
- 관찰된 실패: "use Astryx"라는 문구가 없으면 Claude Code가 설치된 플러그인을 무시하고 "goes back to writing the interface its own way." 베타라서 브라우저 확인이 필요하다 — [lucadidomenico.studio](https://lucadidomenico.studio/en/blog/astryx-meta-design-system-claude-code)
- 과적합 억제로 볼 수 있는 구조 장치: 슬러그는 데이터가 아니라 패턴 이름(`data-table`). 내비게이션은 inert(`href="#"`). 다중 페이지 라우팅 금지. 외부 이미지 금지. 사실적인 목업 데이터 사용 — [Astryx Wiki](https://github.com/meta/astryx/wiki/Contributing-Templates)
- `--json` 출력(`xds --json template --list`)으로 기계가 템플릿 목록을 읽을 수 있다 — [PR #1393](https://github.com/meta/astryx/pull/1393)
- **OpenUI/Thesys**: 템플릿을 복사하지 않고 런타임에 생성한다. 컴포넌트 라이브러리를 정의하고, 거기서 시스템 프롬프트를 생성하고, 모델 출력을 스트리밍하면서 렌더링한다. Thesys는 "does not stream React"이고 UI 표현을 스트리밍해 클라이언트 SDK가 React로 변환한다. 컴포넌트는 Radix와 shadcn/ui 패턴 위에 만들었다. 공식 출처는 벤더 문서와 출시 페이지뿐이다 — [Thesys architecture blog](https://thesys.dev/blogs/generative-ui-architecture); [Thesys docs](https://docs.thesys.dev/); [The New Stack](https://thenewstack.io/generative-ui-for-devs-more-than-ai-assisted-design/)
- OpenUI는 AI 코딩 어시스턴트용 Agent Skill을 제공한다(검색 요약 기준) — [context7: thesysdev/openui](https://context7.com/thesysdev/openui)
- shadcn registry `docs` 필드는 설치 시 CLI 메시지를 보여준다. 이 채널로 에이전트에게 템플릿 사용 지침을 전달할 수 있다 — [shadcn](https://ui.shadcn.com/docs/registry/registry-item-json)

### Inferences
- 에이전트용 템플릿 시스템의 핵심 부품은 네 가지로 정리된다. (1) 의도로 템플릿을 고르는 검색(build/rank), (2) 전체 코드 대신 뼈대만 주는 skeleton 출력, (3) 프로젝트에 상주하는 지침 파일(AGENTS.md), (4) 결과 검사(doctor). Pottery의 `pottery build`, 템플릿 스킬, 레지스트리 빌드 검사는 이미 같은 방향이다.
- skeleton 모드가 과적합 방지에 가장 직접적이다. 목업 콘텐츠가 없으면 에이전트가 템플릿의 예시 데이터나 도메인을 그대로 베낄 여지가 줄어든다. 패턴 이름 슬러그와 domain-free 설명도 같은 효과를 낸다.
- "use Astryx" 문구가 없으면 무시되는 문제는 템플릿 구조보다 스킬 트리거 설계의 문제다. 스킬 description과 AGENTS.md의 강제 문구가 중요하다.
- Thesys식 런타임 생성은 복사형과 축이 다르다(사용자 대면 생성 UI). Pottery의 "코드를 사용자 프로젝트에 복사" 모델과는 경쟁 관계가 아니라 참고 대상이다.

### Gaps
- Astryx 공식 문서 사이트(astryx.atmeta.com)의 템플릿 페이지는 404였다. "keep frame/gap/padding, replace content"라는 원문 표현을 1차 출처에서 확인하지 못했다. 가장 가까운 1차 표현은 README의 "content-only"와 위키의 Layout 루트 규칙이고, 2차 출처가 인용한 스킬의 "keeps its structure and spacing"이 있다.
- v0의 registry 연동("Open in v0")이나 shadcn MCP 서버가 블록/페이지를 에이전트에 어떻게 노출하는지는 조사하지 못했다.
- 에이전트가 템플릿에 과적합하는 현상을 측정한 자료(eval, 블로그)는 찾지 못했다.
