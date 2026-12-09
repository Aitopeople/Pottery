# 페이지 템플릿·어드민 키트·블록 라이브러리: 개발자/제품팀의 실제 요구와 불만 (시각 디자인 이외)

> 조사일 2026-12-09. 근거 종류: GitHub 이슈/디스커션(반응 수 기준 상위, GitHub Search API로 추출), UX 리서치(NN/g, Baymard, Smashing, Pencil & Paper), 커뮤니티 레퍼런스 구현.
> **수집 한계:** Reddit은 자동 조회가 차단되어(JSON 엔드포인트 응답 없음) Reddit 1차 인용을 확보하지 못했다. HN은 Algolia API로 검색했지만 "admin template" 관련 스토리가 모두 점수 25 이하, 댓글 0~9개라 신호가 거의 없었다. 그래서 커뮤니티 근거는 GitHub 이슈 트래커 위주다.
> 날짜 표기: 2024년 이전 자료에는 [구자료]를 붙였다.

## 1. 반복되는 불만: 템플릿이 "실제 앱"이 되지 못하는 지점

### Takeaway
가장 큰 반응을 모은 불만은 외관이 아니다. ① 프레임워크/의존성 변화(Tailwind v4, React 19, Next 15, TanStack Query v5, AntD v6)를 따라가지 못해 생기는 깨짐, ② 데모가 클라이언트 전용이라 실제 서버 데이터(서버 페이지네이션, 필터, 원격 검색)에 연결하면 재사용성이 무너지는 문제, ③ 기본 프리미티브(멀티셀렉트, 연도 선택 가능한 날짜 선택기, 시간 선택기, 파일 드롭존, 태그 입력)가 없어 폼 페이지를 완성할 수 없는 문제, ④ 번들로 들어온 시스템(i18n, 권한, 상태관리)을 걷어내기 어려운 문제다.

### Cited Findings
**의존성 변화와 락인**
- shadcn/ui에서 "Tailwind v4 and React 19" 이슈가 반응 252개로 2025년 이후 최상위다(2025-02-06). — [shadcn-ui/ui#6585](https://github.com/shadcn-ui/ui/issues/6585)
- Tailwind v4에서 버튼 hover 시 cursor pointer가 사라지는 버그가 반응 129개, 아직 open 상태다(2025-03-03). — [shadcn-ui/ui#6843](https://github.com/shadcn-ui/ui/issues/6843)
- Theme Provider가 Next.js 15.0.1에서 hydration 오류를 낸다는 이슈가 반응 99개, open이다(2024-10-24). 다크 모드가 SSR 프레임워크 버전에 민감하다는 근거다. — [shadcn-ui/ui#5552](https://github.com/shadcn-ui/ui/issues/5552)
- Refine의 상위 이슈 대부분이 호환성 요구다. React Query v5 호환(32, 2023), AntD v6 지원(25, 2025-12, open), core v5 업그레이드(TanStack Query v5 + React 19)(22, 2025-07), React 19 지원(13, 2024-12), Mantine v7 지원(6, 2023). — [refine#5370](https://github.com/refinedev/refine/issues/5370), [refine#7140](https://github.com/refinedev/refine/issues/7140), [refine#6878](https://github.com/refinedev/refine/issues/6878), [refine#6574](https://github.com/refinedev/refine/issues/6574)
- TanStack Table은 React Compiler + React 19에서 테이블이 다시 렌더링되지 않는다는 이슈가 반응 66개다(2024-05-18). — [TanStack/table#5567](https://github.com/TanStack/table/issues/5567)
- Tremor 사용자들은 Vercel 인수 뒤 유지보수가 이어질지 묻고 있다. "Vercel이 Tremor를 사서 없애려는 것 아니냐"는 이슈(반응 12, 2025-09, open)와 지속 지원 질의(2025-05, open)가 있고, Tailwind v4 미지원 버그(8)도 있다. — [tremor#148](https://github.com/tremorlabs/tremor/issues/148), [tremor#140](https://github.com/tremorlabs/tremor/issues/140), [tremor#127](https://github.com/tremorlabs/tremor/issues/127)

**번들 시스템을 걷어내기 어려움** [구자료]
- Ant Design Pro에서 "국제화와 권한 시스템을 어떻게 제거하나요"(如何移除国际化和权限系统)가 반응 42개다(2019). 템플릿에 내장된 i18n/RBAC가 오히려 제거 비용이 된 사례다. — [ant-design-pro#3775](https://github.com/ant-design/ant-design-pro/issues/3775)
- 같은 저장소에서 "Flux/Redux를 참을 수 없다, 다들 Facebook 규모 앱이냐"는 불만이 반응 40개다(2018). 템플릿이 강제하는 상태관리 아키텍처가 과하다는 지적이다. — [ant-design-pro#1516](https://github.com/ant-design/ant-design-pro/issues/1516)
- 같은 저장소의 "TypeScript 버전을 달라"(37, 2017)와 react-admin의 "Add Typescript types"(146, 2020)는 타입 지원이 기본 요구임을 보여준다. — [ant-design-pro#93](https://github.com/ant-design/ant-design-pro/issues/93), [react-admin#4505](https://github.com/marmelab/react-admin/issues/4505)

**데모 데이터 / 실제 데이터 연결 부재**
- shadcn data-table 예제에 서버 페이지네이션을 붙이는 방법을 묻는 디스커션(#592, 원글 추천 24, 2023-06~2024-11)에서 핵심 불만은 이렇다. 예제가 전체 데이터를 클라이언트로 가져오고, 테이블을 controlled로 만들면 재사용 가능한 DataTable 구조가 깨진다. 공식 답 없이 gist와 서드파티 저장소로 해결하고 있다. — [shadcn-ui/ui discussion #592](https://github.com/shadcn-ui/ui/discussions/592)
- "원격 검색 Combobox 예제" 요청(반응 42, 2023) [구자료]. — [shadcn-ui/ui#868](https://github.com/shadcn-ui/ui/issues/868)
- Laravel+Inertia+shadcn 사례: 서버 측 필터인데 클라이언트 filtered row model을 그대로 둬서, 네트워크 응답은 맞는데 검색 결과가 테이블에 반영되지 않았다(2025-03). — [Laracasts](https://laracasts.com/discuss/channels/vue/laravel-12-vue-inertia-shadcn-ssr-datatable)
- 수동(서버) 필터 모드에서는 faceted filter 옵션과 min/max 값을 데이터에서 계산할 수 없으니 직접 공급해야 한다. — [shadcn-react-table docs: Server-side data](https://monabbir-ahmmad.github.io/shadcn-react-table/docs/guides/server-side/)
- ThemeForest류 어드민 템플릿은 주로 프런트엔드뿐이라 백엔드 없이 원하는 데이터를 보여주도록 구성할 수 없다는 커뮤니티 답변이 있다. — [DigitalOcean Community](https://www.digitalocean.com/community/questions/how-to-set-a-admin-dashboard)
- Flowbite Astro 어드민은 샘플 데이터를 로컬 JSON에 두고, 기본값으로 랜덤화하며 끄는 플래그를 둔다. 데모 데이터가 앱 구조에 섞여 있는 전형적 구조다. — [Flowbite Astro Admin Dashboard (docsearch)](https://docsearch.algolia.com/mcp/docs/repo/themesberg/flowbite-astro-admin-dashboard)
- shadcn 기반 어드민 커스터마이즈 문서는 바꿔야 할 항목으로 테마 설정, 디자인 토큰, 내비게이션, 브랜딩, 라우트, 데모 콘텐츠를 나열한다. — [shadcnstudio customization docs](https://shadcnstudio.com/docs/documentation-admin/customization)

**레이아웃/반응형**
- "모바일에서 사이드바 항목 클릭 시 닫기" 요청이 반응 113개, open이다(2024-10). — [shadcn-ui/ui#5561](https://github.com/shadcn-ui/ui/issues/5561)
- "Sidebar가 헤더 내비게이션과 호환되지 않는다"는 버그가 반응 36개, open이다(2024-10). — [shadcn-ui/ui#5629](https://github.com/shadcn-ui/ui/issues/5629)
- Dialog overflow 동작(151, 2023) [구자료], 고정 헤더 + 스크롤 본문 테이블(32, 2023) [구자료], Data Table이 column size를 무시한다(31, 2024-02). — [#16](https://github.com/shadcn-ui/ui/issues/16), [#1151](https://github.com/shadcn-ui/ui/issues/1151), [#2854](https://github.com/shadcn-ui/ui/issues/2854)

**시장 구조**
- 2026년 벤더/어필리에이트 리뷰들은 대체로 이 경로를 권한다. 공식 shadcn dashboard-01 블록으로 시작하고, 인증과 라우팅이 필요해지면 MIT 스타터(next-shadcn-dashboard-starter, satnaing/shadcn-admin)로 옮기고, 페이지 수가 많이 필요할 때만 유료 키트를 산다. 일부 "무료판"은 라이트 모드만 들어 있는 데모 수준이다. 이해관계가 있는 출처다. — [horizonx.so](https://horizonx.so/blog/shadcn-dashboard-templates), [adminlte.io](https://adminlte.io/blog/shadcn-admin-dashboard-templates/)
- 벤더 페이지는 "135+ pages, 350+ components" 같은 양적 수치를 판매 포인트로 내세운다(양이 곧 비대함으로 이어질 수 있다는 점은 추론). — [WebSearch 결과 중 Gumroad 리스팅 예](https://lettstartdesign.gumroad.com/l/adminator-bootstrap-admin-dashboard-template)

### Inferences
- "advanced" 템플릿의 1순위 요건은 시각 품질보다 업그레이드 내성이다. 의존성이 적어야 하고, 프레임워크 메이저 버전(React 19/Compiler, Tailwind v4, Next 15+)에서 깨지지 않아야 한다. shadcn/Refine/TanStack/Tremor 모두 상위 이슈가 호환성이다.
- 데이터 계층은 "어댑터 하나만 바꾸면 되는" 형태여야 한다. 데모 데이터를 fixture/어댑터로 분리하고, 같은 컴포넌트가 client 모드와 server(manual) 모드를 모두 지원하면서 재사용성을 잃지 않아야 한다. 디스커션 #592의 핵심 요구가 이것이다.
- i18n, 권한, 상태관리를 내장한다면 opt-in/제거 가능하게 설계해야 한다. AntD Pro 사례는 "넣는 것"보다 "빼는 것"이 더 많이 요청됐음을 보여준다.
- 다크 모드 자체보다는 SSR hydration 안전성과 깜빡임 없는 테마 전환이 실제 문제다.

### Gaps
- Reddit(r/reactjs, r/webdev, r/SaaS, r/nextjs) 1차 인용 미확보: 자동 조회가 차단됐다. "템플릿 샀다가 후회" 류의 정성 근거는 이번 노트에 없다.
- 접근성 실패, RTL 미지원에 대한 반응 상위 GitHub 이슈는 이번 쿼리에서 잡히지 않았다. 문제가 없어서인지 검색 범위 탓인지는 판단할 수 없다.
- 낙관적 업데이트(optimistic update)에 대한 템플릿 사용자 불만 근거를 찾지 못했다.
- 번들 크기(bloat)를 정량 비교한 자료를 찾지 못했다.

## 2. 페이지 유형별로 가장 많이 요청되는 기능

### Takeaway
데이터 테이블에서는 서버 측 페이지네이션/정렬/필터, URL 동기화, 고급 필터, 선택 시 나타나는 액션 바, 컬럼 가시성/고정/크기 조정, 고정 헤더, 밀도 설정, 보기 저장, 가상화가 반복 요구된다. 폼에서는 기본 입력 프리미티브(멀티셀렉트, 날짜(연도 이동, 직접 입력), 시간, 드롭존, 태그 입력)와 폼 라이브러리 통합, 단계형 마법사의 진행 저장이 핵심이다. 대시보드·설정·인증은 1차 커뮤니티 근거가 약하다.

### Cited Findings
**데이터 테이블 / 리스트**
- 커뮤니티 표준이 된 shadcn 서버 테이블 tablecn(★6.4k)이 구현한 기능 목록은 사실상의 요구 명세로 볼 수 있다. 서버 측 페이지네이션·정렬·필터, 커스터마이즈 가능한 컬럼, 컬럼 정의에서 자동 생성되는 필터, Notion/Airtable식 고급 필터, Linear식 command palette 필터 메뉴, 행 선택 시 액션 바, 가상화 무한 스크롤, 실시간 협업. 스택은 Next.js, TanStack Table/DB, Drizzle, Zod. — [sadmann7/tablecn](https://github.com/sadmann7/tablecn)
- 무한 스크롤 요청이 있지만 공식 지원이 없다(2023-06). — [discussion #592](https://github.com/shadcn-ui/ui/discussions/592)
- 벌크 액션은 react-admin에서도 초기부터 요청됐다("Add Bulk Actions to Lists", 20, 2016) [구자료]. CSV 가져오기 요청(20, 2019) [구자료]. 1:N 관계를 컬렉션으로 생성/편집하는 기능(17, 2018) [구자료]. — [react-admin#65](https://github.com/marmelab/react-admin/issues/65), [#3809](https://github.com/marmelab/react-admin/issues/3809), [#1904](https://github.com/marmelab/react-admin/issues/1904)
- TanStack Table: sticky columns(75, 2018) [구자료], 리사이즈 가능한 컬럼(26, 2017) [구자료]. 숫자 필드에서 global filter 오류(39, 2022) [구자료]. — [TanStack/table#848](https://github.com/TanStack/table/issues/848), [#58](https://github.com/TanStack/table/issues/58), [#4280](https://github.com/TanStack/table/issues/4280)
- Pencil & Paper(2026-02-23) 엔터프라이즈 테이블 패턴 정리:
  - 컬럼 추가/제거와 눈에 띄는 리셋, 드래그 재정렬, 좌측(때로 우측) 컬럼 고정, 편집형 테이블의 리사이즈.
  - 용도에 맞는 기본 정렬(최신순, 긴급순), 검색 매칭 하이라이트.
  - 보기 설정을 세션이나 계정 단위로 보존하고 기본 보기 리셋 제공.
  - hover 시 체크박스 표시, 선택 시에만 벌크 액션(Export/Delete/Duplicate) 노출, 선택 시 하단 툴바.
  - 인라인 편집(고위험 데이터는 확장 행이나 모달로 마찰 추가), 종료 시 확정(Enter, 클릭 아웃, 체크, Save).
  - 행 확장, 사이드 드로어, 전체화면.
  - sticky 헤더(컨트롤 패널 포함), 합계용 sticky 푸터.
  - 밀도 40/48/56px 스위처와 선택 유지.
  - 텍스트 좌측·숫자 우측 정렬, 가운데 정렬 금지, tabular numerals, zebra stripe 지양.
  - 이 글은 빈/로딩/오류 상태와 페이지네이션은 다루지 않는다. — [Pencil & Paper: Data Table Design UX Patterns](https://www.pencilandpaper.io/articles/ux-pattern-analysis-enterprise-data-tables)
- NN/g는 테이블이 지원해야 할 4가지 작업을 든다. 조건에 맞는 레코드 찾기, 데이터 비교, 단일 행 보기/편집/추가, 레코드에 대한 작업 수행. 별도 글에서 벌크 액션, 대형 테이블, 모바일 테이블을 다룬다(검색 스니펫 기준, 원문 전문 미확인). — [NN/g tables topic](https://www.nngroup.com/topic/tables/), [NN/g Data Tables](https://nngroup.com/articles/data-tables)

**폼 / 마법사**
- shadcn에서 반응 상위 항목 상당수가 폼 프리미티브다(모두 2023, [구자료]이지만 반응 수 최상위권).
  - Multi select: 306, 아직 open
  - Datepicker에서 연도 선택 불가: 260. 생년월일 입력 시 클릭을 계속 반복해야 한다는 불만.
  - Time picker: 239
  - Dropzone: 188
  - 날짜 직접 타이핑: 68
  - Input with tags: 106, 2024
  - 입력 필드 아이콘: 61
  - — [#66](https://github.com/shadcn-ui/ui/issues/66), [#546](https://github.com/shadcn-ui/ui/issues/546), [#255](https://github.com/shadcn-ui/ui/issues/255), [#163](https://github.com/shadcn-ui/ui/issues/163), [#448](https://github.com/shadcn-ui/ui/issues/448), [#3647](https://github.com/shadcn-ui/ui/issues/3647), [#1562](https://github.com/shadcn-ui/ui/issues/1562)
- @tanstack/react-form 통합 요청(38, 2024-07). 폼 라이브러리 선택이 react-hook-form에 고정되는 데 대한 요구다. — [shadcn-ui/ui#4470](https://github.com/shadcn-ui/ui/issues/4470)
- react-admin: AutocompleteArrayInput에서 format/parse 사용 시 선택지가 리셋되며 깜빡인다(20, 2022) [구자료]. FieldArray 기반 임베디드 배열 RFC(19, 2017) [구자료]. — [react-admin#8032](https://github.com/marmelab/react-admin/issues/8032), [#695](https://github.com/marmelab/react-admin/issues/695)
- NN/g 마법사 가이드(2017) [구자료]:
  - 드물게 수행하는 설정형 작업에 쓰고, 반복 작업에는 더 빠른 입력 경로를 제공한다.
  - 전체 단계 목록과 현재 단계를 표시한다.
  - 이전/다음 버튼에는 일반 라벨 대신 행동을 담은 라벨을 쓴다.
  - 중간에 나가도 상태를 저장하고 재개할 수 있게 한다.
  - 각 단계는 자기완결적이어야 한다.
  - 이전 선택을 다음 사용 시 기본값으로 재사용한다.
  - — [NN/g: Wizards](https://www.nngroup.com/articles/wizards/)

**대시보드**
- NN/g는 대시보드를 운영형(시간 압박)과 분석형(의사결정 지원)으로 나눈다. 수량 비교에는 위치와 길이가 가장 적합하고, 정렬된 막대가 비교에 유리하며, 지도는 빠른 수량 판독에 약하다고 본다. — [NN/g: Dashboards & preattentive attributes](https://www.nngroup.com/articles/dashboards-preattentive/)
- Tremor: 이중 축 콤보 차트 요청(2025-01), react-day-picker v9 예제 업그레이드 요청(2025-02), MultiSelect 누락(2024-09). — [tremor#110](https://github.com/tremorlabs/tremor/issues/110), [#118](https://github.com/tremorlabs/tremor/issues/118), [#93](https://github.com/tremorlabs/tremor/issues/93)
- shadcn에서 차트 요청(31, 2023) [구자료]. 이후 Charts가 추가됐다. — [shadcn-ui/ui#897](https://github.com/shadcn-ui/ui/issues/897)

**설정 / 권한 / 인증**
- Ant Design Pro에서 "권한 데모" 요청이 반응 36개다(2018) [구자료]. 반대로 권한 시스템 제거 방법 질문은 42개다(위 1절). RBAC는 필요하지만 교체/제거가 가능해야 한다. — [ant-design-pro#575](https://github.com/ant-design/ant-design-pro/issues/575), [#3775](https://github.com/ant-design/ant-design-pro/issues/3775)
- Refine 데이터 프로바이더 확장 요구: ts-rest(10), OpenAPI 코드젠(10), tRPC(8), Convex(8, 2025). 백엔드 연결 방식이 다양하다는 근거다. — [refine#6194](https://github.com/refinedev/refine/issues/6194), [#5623](https://github.com/refinedev/refine/issues/5623), [#4819](https://github.com/refinedev/refine/issues/4819), [#6841](https://github.com/refinedev/refine/issues/6841)

### Inferences
- 테이블 템플릿이 "advanced"라고 하려면 최소한 다음이 필요하다(tablecn, Pencil & Paper, #592를 종합한 추론).
  - 서버/클라이언트 모드 전환과 URL 상태 동기화
  - 고급 필터와 파셋 옵션을 외부에서 주입하는 기능
  - 선택 시 액션 바(벌크 작업, 내보내기)
  - 컬럼 가시성·순서·고정·크기 조정과 리셋
  - 저장된 보기(세션/계정)
  - 밀도 설정, sticky 헤더
  - 행 확장 또는 드로어 상세
  - 대용량 데이터용 가상화
- 폼 페이지 템플릿은 기본 입력 프리미티브가 갖춰지지 않으면 성립하지 않는다. shadcn 반응 상위 4개 중 3개가 폼 입력이다. 마법사형 폼에는 단계 표시, 행동 라벨 버튼, 진행 저장/재개, 단계별 자기완결성이 필요하다.
- 대시보드에 대해서는 날짜 범위, 기간 비교, 드릴다운을 요구한다는 1차 커뮤니티 근거를 이번 조사에서 확보하지 못했다. NN/g 근거는 시각 인코딩 차원에 머문다.

### Gaps
- 대시보드의 날짜 범위 선택, 이전 기간 비교, 드릴다운 요구를 직접 보여주는 이슈나 스레드를 찾지 못했다(Reddit 차단, Tremor 트래커 활동량이 적음).
- 설정 페이지(섹션 구조, danger zone)와 인증(SSO, 2FA, passwordless, passkey)에 대한 템플릿 사용자 요구 근거를 찾지 못했다. 이번 노트는 이 두 영역을 지지하지 못한다.
- 폼 autosave, dirty-state(이탈 경고)에 대한 1차 근거가 없다. NN/g 마법사의 "진행 저장"만 관련 근거다.
- Tailwind UI/Catalyst의 공개 이슈 트래커가 없어 해당 키트에 대한 불만은 확보하지 못했다.

## 3. UX 리서치가 말하는 상태(empty/loading/error)와 폼 검증

### Takeaway
UX 리서치는 템플릿이 흔히 빠뜨리는 상태 설계를 명확히 요구한다. 빈 상태에는 상태 메시지, 기능 설명, 바로가기 행동이 있어야 하고, 로딩 중에 "데이터 없음"을 보여주면 안 된다. 폼 검증은 필드를 벗어날 때(blur) 인라인으로 보여주되, 제출 시 오류 처리와 상단 오류 요약을 함께 둬야 한다.

### Cited Findings
- NN/g(Kate Kaplan, 2021) [구자료] 복잡한 앱의 빈 상태 3원칙:
  - 시스템 상태를 알린다. 예: 선택한 기간에 표시할 레코드가 없다는 메시지.
  - 로딩 중에 "No records"를 보여주는 것은 오해를 부른다. 진행 표시기를 써야 한다.
  - 맥락 안에서 학습 단서를 준다. 예: 즐겨찾기에 별표하면 여기 나타난다는 안내.
  - 핵심 작업으로 가는 직접 경로(Create 버튼, Learn more)를 제공한다.
  - Loggly 사례는 "데이터 소스 추가"와 "데모 데이터로 둘러보기" 두 경로를 제시한다.
  - 단, 이 글은 no-data, no-results, error를 형식적으로 구분하지 않는다.
  - — [NN/g: Designing Empty States in Complex Applications](https://www.nngroup.com/articles/empty-state-interface-design/)
- Baymard(2024-01): 31%의 사이트가 인라인 검증이 전혀 없다. 인라인 검증이 제출 시 오류 처리를 완전히 대체하지는 못한다. 사용자가 인라인 오류가 떠 있는 상태로도 제출하기 때문이다. — [Baymard: Inline Form Validation](https://baymard.com/blog/inline-form-validation)
- NN/g: 사용자가 필드 입력을 마치고 다음 필드로 넘어가기 전에는 오류를 보여주지 말고, 폼 상단에 오류 요약을 둘 것을 권한다. — [NN/g: Errors in Forms Design Guidelines](https://www.nngroup.com/articles/errors-forms-design-guidelines/)
- Smashing(Vitaly Friedman, 2022) [구자료] 라이브 검증 UX 종합 가이드와 오류 메시지 UX 가이드. 본문 세부는 이번에 열람하지 못했다. — [Smashing: A Complete Guide To Live Validation UX](https://smashingmagazine.com/2022/09/inline-validation-web-forms-ux/), [Smashing: Designing Better Error Messages UX](https://smashingmagazine.com/2022/08/error-messages-ux-design)
- Pencil & Paper(2026) 테이블 글은 빈/로딩/오류 상태를 다루지 않고 별도 자료로 넘긴다. 이 상태들이 테이블 패턴 문서에서도 자주 빠진다는 방증이다. — [Pencil & Paper](https://www.pencilandpaper.io/articles/ux-pattern-analysis-enterprise-data-tables)

### Inferences
- 템플릿 페이지마다 최소 상태 세트가 필요하다.
  - 첫 사용 빈 상태: 설명과 생성 CTA, 선택적으로 데모 데이터 로드
  - 필터 결과 없음: 필터 해제 CTA
  - 로딩: 스켈레톤. "없음" 메시지와 겹치면 안 된다.
  - 오류: 재시도 제공
  - 권한 없음
  - 이 가운데 "권한 없음"은 리서치 근거가 아니라 RBAC 요구(2절)에서 끌어낸 추론이다.
- 폼 템플릿은 세 가지를 함께 갖춰야 한다. blur 시점 인라인 검증, 제출 시 상단 오류 요약과 첫 오류 필드로 포커스 이동, 서버 오류를 필드에 매핑하는 기능. 포커스 이동과 서버 오류 매핑은 NN/g와 Baymard 권고를 구현 수준으로 옮긴 추론이다.

### Gaps
- 로딩 상태(스켈레톤 vs 스피너, 지연 임계값)에 대한 NN/g/Baymard 원문을 이번에 열람하지 못했다.
- 접근성(키보드 그리드 내비게이션, aria-sort, 라이브 영역 알림)에 대한 테이블 특화 리서치는 이번 조사 범위에서 확보하지 못했다.
- RTL/i18n UX 리서치 근거 없음.

## 4. 라이브러리별 GitHub 신호 요약 (반응 수 상위, 2026-12-09 GitHub Search API 기준)

### Takeaway
라이브러리마다 상위 이슈의 성격이 다르다. shadcn/ui는 폼 프리미티브와 레이아웃(사이드바), Refine은 의존성 호환, react-admin은 타입과 벌크/임포트 같은 CRUD 기능, Ant Design Pro는 내장 시스템(i18n, 권한, 상태관리)의 무게, TanStack Table은 sticky/resize 레이아웃과 React 버전 호환, Tremor는 유지보수 지속성이 상위를 차지한다.

### Cited Findings
| 라이브러리 | 상위 이슈 (반응 수, 연도) | 성격 |
|---|---|---|
| shadcn/ui | Multi select (306, 2023, open), Tailwind v4 & React 19 (252, 2025), Datepicker 연도 선택 (260, 2023), Time picker (239), Dropzone (188), 모바일 사이드바 닫기 (113, 2024, open), Next 15 테마 hydration (99, 2024, open) | 폼 프리미티브, 호환성, 레이아웃 |
| Refine | React Query v5 (32), AntD v6 (25, 2025, open), core v5 (22, 2025) | 의존성 호환 |
| react-admin | TypeScript 타입 (146, 2020), Bulk Actions (20, 2016), CSV Import (20, 2019) | 타입, CRUD 기능 |
| Ant Design Pro | i18n·권한 제거 방법 (42, 2019), Flux/Redux 과잉 불만 (40, 2018), TS 버전 (37, 2017), 권한 데모 (36, 2018) | 내장 시스템의 무게 |
| TanStack Table | Sticky columns (75, 2018), React Compiler/19 재렌더 (66, 2024), ColumnDef 타입 오류 (78, 2022) | 레이아웃, 타입, 호환 |
| Tremor | Vercel 인수 후 존속 우려 (12, 2025, open), Tailwind v4 미지원 (8, 2025) | 유지보수 지속성 |

출처: [shadcn-ui/ui issues](https://github.com/shadcn-ui/ui/issues?q=is%3Aissue+sort%3Areactions-%2B1-desc), [refinedev/refine issues](https://github.com/refinedev/refine/issues), [marmelab/react-admin issues](https://github.com/marmelab/react-admin/issues), [ant-design/ant-design-pro issues](https://github.com/ant-design/ant-design-pro/issues), [TanStack/table issues](https://github.com/TanStack/table/issues), [tremorlabs/tremor issues](https://github.com/tremorlabs/tremor/issues). 개별 링크는 1·2절 참조.

### Inferences
- 반응 수는 저장소 나이와 사용자 규모에 좌우되므로 라이브러리 간 절대 비교는 부적절하다. 라이브러리 안에서 우선순위를 보는 용도로만 쓴다.
- "복사해서 소유하는(vendored)" 모델(shadcn)에서도 상위 불만은 업스트림 호환성이다. 따라서 Pottery 템플릿은 의존성이 업그레이드될 때 무엇을 고쳐야 하는지 알려주는 장치(변경 로그, 마이그레이션 노트, 레지스트리 빌드 검증)가 차별점이 될 수 있다(추론).

### Gaps
- GitHub Discussions(shadcn "blocks" 카테고리 등)의 추천 수 상위 목록은 Search API로 조회할 수 없어 #592 외에는 확인하지 못했다.
- Ant Design Pro의 2024~2026 이슈는 반응 상위에 오르지 않았다. 최근 불만 동향은 미확인이다.
