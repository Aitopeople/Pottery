# AI UI 생성기·앱 빌더의 페이지 수요와 개발자 설문 (조사일 2026-12-09)

## 1. AI 생성기(v0, Lovable, Bolt, Replit, Figma Make, Claude, Stitch)는 어떤 화면을 가장 많이 만드는가

### Takeaway
도구 벤더가 공개한 "카테고리별 점유율" 공식 통계는 사실상 없다. 정량 데이터는 Taskade Genesis 자체 센서스(대시보드·분석 28.2%로 1위)와 Hostinger Horizons(사업자/포트폴리오 사이트 49%, SaaS 대시보드 5%)뿐이다. 나머지는 정성 자료지만 방향은 같다. 대시보드·관리자 패널·내부 도구가 "앱"형 빌더의 주력이고, 랜딩/마케팅 페이지는 v0·웹사이트 빌더 쪽에서 우세하다.

### Cited Findings
**정량 데이터 (자사 데이터, 감사 없음)**
- Taskade Genesis 센서스(2026-06-12 발행). 유료·상위 트래픽 앱 471개를 트래픽 점유율로 분류했다. 대시보드·분석 28.2%(151개 앱), 계산기·도구 12.9%, 예약·이벤트 10.0%, 교육 7.7%, 프로젝트·태스크 5.6%, 웹사이트·포털 5.1%, 이커머스·재고 5.0%, 미디어 3.5%, 기타 업무(CRM·재무·HR·지원·법무·물류) 16.1%, 미분류 5.9%. 자사 마케팅 콘텐츠이고 상위 유료 운영자 쪽으로 치우쳐 있다. — [Taskade, What People Actually Build With AI (2026)](https://www.taskade.com/blog/what-people-build.md)
- 같은 글은 Hostinger Horizons(2026-03, 사용자 100만 명)를 인용한다. 사업자/포트폴리오 사이트 49%, 이커머스 10%, 콘텐츠/학습 6%, SaaS 대시보드·도구 5%, 기타 30%. 무엇을 실행하느냐가 아니라 무엇을 퍼블리시하느냐를 잰 수치다. 원 출처 링크는 확인하지 못했다(2차 인용). — [Taskade (2026)](https://www.taskade.com/blog/what-people-build.md)
- Lovable "Build Economy" 보고서(2026-06-09). 누적 5천만+ 프로젝트, 주당 약 100만 개 신규, 월 7.2억 방문. 빌더의 80%가 비기술직이라고 자기 응답했다. 사례로 웹사이트, 내부 도구, CRM, 재고 시스템, HR 플랫폼, 이커머스 스토어를 드는데 **카테고리 비율은 공개하지 않았다**. 근거는 2025-01~2026-05 사용 데이터와 2026-05 사용자 설문이다. — [The Next Web (2026-06-09)](https://thenextweb.com/news/lovable-build-economy-500m-arr-vibe-coding)
- 프로젝트 총수는 출처마다 다르다(5천만 vs 7천만+). — [communityone.io](https://communityone.io/servers/1119885301872070706/lovable/news/50m-projects-built-lovable-data-report-2026-06-09/); [devgraphiq](https://devgraphiq.com/lovable-stats/)
- 일일 프로젝트 수도 시점·출처마다 다르다. Lovable 마케팅 페이지는 하루 20만+, TechCrunch(2025-12, 2차 인용)는 하루 10만+이다. — [rapidevelopers.com](https://www.rapidevelopers.com/blog/what-is-lovable-used-for-a-practical-look-at-what-it-builds-well)
- 프로젝트 유형별 만족도(eesel.ai가 인용한 "개발자 설문", 방법론 검증 불가). 랜딩 페이지 85%, 시각 프로토타입 80%, 단순 내부 도구 65%, 결제 포함 SaaS 40%, 복잡한 SaaS 25%, 멀티유저 플랫폼 18%. 점유율이 아니라 만족도 수치다. — [eesel.ai Lovable pricing guide](https://www.eesel.ai/blog/lovable-pricing)

**Claude (Anthropic Economic Index)**
- 2025-04 소프트웨어 개발 보고서. 코딩 대화의 12%가 "UI/UX 컴포넌트 개발", 8%가 "웹·모바일 앱 개발"이었고, 상위 5개 작업 중 2개가 사용자 대면 앱 개발이었다. 언어는 JS/TS 31%, HTML/CSS 28%(Artifacts 때문에 Claude.ai의 HTML 비중이 다소 부풀려졌을 수 있다고 명시), Python 14%, SQL 6%. 스타트업 작업은 Claude Code 대화의 32.9%, 엔터프라이즈는 23.8%였다. — [Anthropic, AI's impact on software development (2025-04-28)](https://www.anthropic.com/research/impact-software-development)
- 2026-06 보고서는 artifact 유형을 분류했다. 설명 17%, 문서·보고서 15%, 가이드 11%. 검색 스니펫 기준이고 UI/웹 artifact 비중은 확인하지 못했다. — [Anthropic Economic Index June 2026](https://anthropic.com/research/economic-index-june-2026-report)

**v0 (Vercel)**
- 공식 카테고리 통계는 없다. 제3자(비공식·홍보성) 사이트의 포크 수는 Optimus(AI/SaaS 랜딩) 4.9k, KATACHI(이커머스) 3.3k, COMPUTE(AI 에이전트 도구) 2.8k, SalesOps(대시보드) 888, Homie(부동산) 609이다. — [v0-premium-templates (비공식)](https://v0-premium-templates.vercel.app/best-v0-templates)
- v0.app 커뮤니티 프로필의 인기 항목은 "Pointer AI landing page"(20.2K), "Dashboard – M.O.N.K.Y"(10.9K), "Saas Landing Page"(9.6K) 등이다. 조회·참여 지표일 뿐 공식 순위는 아니다. — [v0.app 커뮤니티](https://v0.app/pireire)

**Bolt.new**
- 비중 통계는 없다. Bolt 리더는 인터뷰에서 사용자의 60~70%가 비기술직이라고 추정했다(공식 통계 아님). 마케팅 임원은 초기에 경험 많은 개발자가 프런트엔드 작업을 가속하는 용도로 채택했고, 원래 가설은 마케터의 랜딩 페이지와 기술 문서 사이트였다고 말했다. — [Sacra 인터뷰](https://sacra.com/research/marketing-executive-bolt-code-vs-visual/); [The New Stack](https://thenewstack.io/how-developers-are-using-bolt-a-fast-growing-ai-coding-tool/)

**Replit Agent**
- 비중 통계는 없다. Sacra 분석은 학생에서 비기술 업무 사용자로 이동해 "내부 도구의 기본 장소"가 되는 흐름이라고 본다. 예시는 마케팅 계산기, 내부 대시보드, 견적 도구, 교육용 게임, SQL 검색 앱이다. — [Sacra](https://sacra.com/chat/h/4f42634f-48d6-4025-9d5b-f3d42ccc32ac/)
- 2026 리뷰는 비기술 팀용 내부 도구(경비 보고, 단순 CRUD 대시보드)를 강점으로, 복잡한 앱은 약점으로 꼽는다. — [TechSifted via DEV](https://dev.to/techsifted/replit-agent-review-2026-build-entire-apps-with-a-prompt-1gp6)

**Figma Make / Google Stitch**
- 사용 통계는 없다. 리뷰들은 Stitch를 초기 아이디에이션 도구로 본다. 대표 출력은 대시보드, 프로필 페이지, 소셜 피드, 온보딩/홈 화면이다. — [MindStudio](https://www.mindstudio.ai/blog/what-is-google-stitch-ai-design-tool)
- 한 실사용 리뷰어는 대시보드, SaaS, 엔터프라이즈 UI처럼 복잡한 레이아웃에서 시각 결함이 두드러지고, 플로우 확장성과 엣지 케이스가 무시된다고 지적했다. — [UX Planet](https://uxplanet.org/google-stitch-vs-figma-ai-i-designed-the-same-mobile-app-with-both-7a219c347dba)

### Inferences
- 사이트형 빌더(Hostinger, v0의 템플릿 포크)는 마케팅·랜딩 페이지 쪽으로, 앱형 빌더(Lovable, Replit, Taskade, Base44)는 대시보드·CRUD·내부 도구 쪽으로 기운다. 둘 다 "가장 흔한 화면"으로 대시보드가 일관되게 상위에 등장한다.
- AI가 잘 만드는 것(랜딩·프로토타입, 만족도 80%대)과 사용자가 실제로 원하는 것(데이터 기반 대시보드·CRUD·멀티유저 앱, 만족도 18~65%)이 어긋난다. 검증된 B2B/관리자 페이지 템플릿과 상태(빈/로딩/에러) 패턴은 이 격차를 메우는 곳에 가치가 있다.
- Anthropic 자료의 "UI/UX 컴포넌트 개발 12%"는 페이지 이전의 컴포넌트 단위 수요도 크다는 신호다.

### Gaps
- v0, Lovable, Bolt, Replit, Figma Make, Stitch 중 어느 곳도 페이지/앱 카테고리별 공식 점유율을 공개하지 않았다(2026-12 기준 검색 결과).
- Lovable Build Economy 원문(thebuildeconomy.lovable.app)은 열어보지 못했다. 카테고리 분포가 있을 수 있다.
- Hostinger Horizons 원 출처와 eesel.ai 인용 설문의 방법론은 확인하지 못했다.
- 인증(로그인/회원가입)·설정·폼 페이지만 따로 잰 데이터는 찾지 못했다.

## 2. 내부 도구 빌더(Retool, Appsmith, Budibase, ToolJet, Refine)에서 인기 있는 앱 유형

### Takeaway
내부 도구는 대시보드, 관리자 패널(CRUD), 데이터 입력, 고객지원 콘솔로 수렴한다(Retool 2020·2021 설문). 2026 Retool 설문에서도 "대체 압력이 큰 SaaS"의 상위는 워크플로 자동화, 내부 관리자 도구, BI였고, IT 밖에서 만든 결과물은 내부 앱 53%, 커스텀 대시보드 51%였다.

### Cited Findings
- Retool State of Internal Tools 2020: 가장 흔한 내부 도구는 대시보드와 관리자 패널(주로 사용자 데이터 관리)이고, 고객지원 도구와 데이터 입력·수집 도구가 뒤를 잇는다. 재고 관리는 니치였다. 주요 이해관계자는 고객서비스·지원, 그다음이 엔지니어링·데이터. (2020) — [Retool 2020](https://retool.com/blog/state-of-internal-tools-2020)
- 2021 설문(The New Stack 보도): 가장 흔한 유형은 대시보드, 관리자 패널, 데이터 입력, 고객지원이었고, 내부 앱을 만드는 사람의 40%가 스프레드시트를 쓴다. (2021) — [The New Stack](https://thenewstack.io/spreadsheets-and-low-code-development-platforms/)
- Retool 블로그: 가장 흔한 관리자 패널은 Firebase용과 MongoDB용이고, NPS 대시보드가 가장 흔한 유스케이스 중 하나다. (연도 미상) — [Retool popular templates](https://retool.com/blog/popular-templates-internal-tools)
- Sacra가 요약한 Retool 자료: 기업이 만드는 내부 도구의 약 80%가 관리자 패널과 대시보드 사이의 단순한 프리미티브 조합에 들어맞는다. 2차 출처라 신중하게 봐야 한다. — [Sacra](https://sacra.com/chat/h/1b3dd70c-b161-46a3-90b3-40a39a4e1deb/)
- Retool 2026 Build vs Buy 보고서(2026-02, 빌더 817명, 2025년 말 조사, 64%가 시니어 매니저 이상):
  - 35%가 SaaS 하나 이상을 커스텀으로 대체했고, 78%가 2026년에 내부 도구를 더 만들 계획이다.
  - 대체 압력이 큰 SaaS 범주: 워크플로 자동화 35%, 내부 관리자 도구 33%, BI 29%, CRM·폼 빌더 25%, 프로젝트 관리 23%, 고객지원 21%.
  - IT 감독 밖에서 만든 것(해당자 기준): 내부 도구/앱 53%, 자동화 워크플로 53%, 커스텀 대시보드 51%, API/웹훅 39%, 데이터 파이프라인 32%, DB 구조 30%.
  - AI 앱 빌더 사용: Lovable 18%, v0 14%, 미사용 56%. LLM 사용률 93%(ChatGPT 70%, Gemini 56%, Claude 53%). AI로 완성 앱 전체를 생성한다는 응답은 31%.
  - 프로덕션 진입 장애: 기술 지식 부족 23%, 우선순위/예산 상실 22%, 코드 환각·잘못된 데이터 구조 22%. AI 생성 코드를 수정 없이 쓰는 비율은 8%.
  — [Retool Build vs Buy 2026](https://retool.com/blog/ai-build-vs-buy-report-2026)
- Retool State of AI Governance 2026(2026-06, CTO/CIO/CISO 307명, Wynter 수행): 93%가 프로덕션의 바이브코딩 도구를 우려하고, 19%가 AI 생성 내부 도구로 인한 프로덕션 사고를 겪었다. — [Retool AI Governance 2026](https://retool.com/blog/ai-governance-report-2026)
- Appsmith, ToolJet, Budibase는 템플릿 인기 순위나 다운로드 수를 공개하지 않는다. ToolJet은 레코드 추가·수정·삭제용 "Admin portal" 템플릿을 제공하고, Budibase는 무료 CRUD 앱 템플릿 30개 이상을 내세운다(벤더 주장). — [ToolJet Admin portal](https://tooljet.com/templates/admin-portal); [Budibase via DEV](https://dev.to/budibase/30-free-crud-app-templates-to-help-speed-up-development-22ab)

### Inferences
- B2B/관리자 수요의 핵심 화면은 대시보드(KPI·차트), 리스트+상세+편집 CRUD, 데이터 입력 폼, 고객지원 콘솔(티켓+고객 프로필), 승인·워크플로 화면이다. 2020년부터 2026년까지 순위가 크게 바뀌지 않았다.
- 2026 데이터에서 BI·커스텀 대시보드와 CRM/폼 빌더 대체 수요가 두드러진다. 템플릿 우선순위로 대시보드, CRUD 리스트/상세, 폼 페이지의 근거가 된다.
- 비개발자가 AI로 만든 내부 도구의 품질·거버넌스 우려(93%)는 일관된 디자인 시스템과 검증 가능한 페이지 패턴에 대한 수요로 이어질 수 있다.

### Gaps
- Retool, Appsmith, ToolJet, Budibase, Refine의 템플릿별 사용량 데이터는 찾지 못했다.
- Retool 2022·2023 보고서의 유형 분포는 확인하지 못했다(검색 결과에 수치 없음).

## 3. 개발자 설문(State of JS/React, State of Frontend, Stack Overflow)의 UI·컴포넌트 관련 수치

### Takeaway
State of React 2025에서 shadcn/ui가 2년 새 사용률 20%에서 56%로 급성장해 라이브러리 전체 3위에 올랐다(2차 보도 기준). 그래도 응답자의 33%는 컴포넌트 라이브러리를 쓰지 않는다. Stack Overflow 2025는 에이전트가 아직 주류가 아니라고 보고했다. 페이지 유형(대시보드·관리자 패널)을 직접 묻는 문항은 주요 개발자 설문에 없다.

### Cited Findings
- State of React 2025(2025-11-19~2026-01-13, 응답자 3,760명): shadcn/ui가 TanStack Query와 Zustand에 이어 전체 3위. 응답자의 33%는 컴포넌트 라이브러리를 쓰지 않고, 쓰는 사람은 평균 2.3개를 써봤다. 애니메이션은 Motion이 55%로 선두. — [Strapi 요약](https://strapi.io/blog/state-of-react-2025-key-takeaways); [The Register (2026-02-17)](https://www.theregister.com/2026/02/17/react_survey_shows_tanstack_gains/)
- shadcn/ui 사용률은 2년 새 20%에서 56%로 올라 성장 폭 1위였고, 보도는 이를 AI 코드 생성 도구와 연결한다. 이 해석은 2차 매체의 것이다. — [iThome](https://www.ithome.com.tw/news/174034)
- Stack Overflow 2025: 52%는 에이전트를 쓰지 않거나 단순 AI 도구만 쓰고, 38%는 도입 계획이 없다. 에이전트 사용자의 70%는 작업 시간이 줄었다고 답했지만 품질이 개선됐다는 응답은 36%다. 76%는 배포·모니터링에 AI를 쓸 계획이 없다. — [Stack Overflow 2025 AI](https://survey.stackoverflow.co/2025/ai); [The New Stack](https://thenewstack.io/23-of-devs-regularly-use-ai-agents-per-stack-overflow-survey/)
- tsh.io State of Frontend 2024: 응답자의 회사 유형은 소프트웨어 개발 서비스 44.6%, 테크 우선 제품 39.8%. UI 라이브러리·디자인 시스템 결과 수치는 확인하지 못했다. — [tsh.io State of Frontend](https://tsh.io/state-of-frontend)
- Progress Telerik의 프런트엔드 개발자 약 120명 현장 설문: 접근성이 불만 3위였고, 디자인 시스템·테마 작업이 반복되는 불만으로 꼽혔다. 비공식·소표본이다. — [Telerik blog](https://www.telerik.com/blogs/ai-cant-solve-all-what-120-frontend-developers-say-they-still-hate-working)

### Inferences
- shadcn/ui의 복사-소유 방식과 AI 생성 도구의 결합이 사실상의 표준이 되고 있다. v0·Lovable 출력이 shadcn 기반이라는 점과 맞물려, "AI가 읽고 조립하기 쉬운 블록·페이지 템플릿" 형식이 유리하다.
- 33%가 라이브러리를 쓰지 않는다는 결과와 접근성·테마 불만을 합치면, 완성 페이지(접근성·상태 포함)를 직접 소유하게 해주는 형태가 차별점이 될 수 있다.

### Gaps
- State of JS 2025, State of React 2025 원문 페이지의 컴포넌트 라이브러리 차트 수치는 직접 확인하지 못했다(2차 보도 기준).
- 어떤 주요 설문도 "어떤 페이지 유형을 가장 많이 만드는가"를 묻지 않는다.
- tsh.io 2024/2025의 UI 라이브러리 섹션 수치는 확보하지 못했다.

## 4. AI 전용 화면(채팅 UI, 에이전트 콘솔, 생성형 UI) 수요 증가 신호(2025~2026)

### Takeaway
채팅·에이전트 UI 전용 컴포넌트 생태계는 빠르게 형성되고 있다(Vercel AI Elements, assistant-ui, CopilotKit, A2UI/AG-UI/MCP Apps 규격). 다만 독립적인 채택 지표(다운로드·설문)는 이번 조사에서 확보하지 못했다. v0 상위 포크 템플릿 중 2개(AI/SaaS 랜딩, AI 에이전트 도구)가 AI 제품용이라는 점은 간접 신호다.

### Cited Findings
- LangChain 문서는 프런트엔드 통합을 이렇게 정리한다. CopilotKit은 구조화된 생성형 UI를 지원하는 풀 AI 채팅 런타임이고, AI Elements는 shadcn/ui 기반의 조합형 AI 채팅 컴포넌트다. — [LangChain docs](https://docs.langchain.com/oss/javascript/langchain/frontend/integrations/overview)
- CopilotKit은 생성형 UI의 세 패턴을 구분한다. 통제형(AG-UI), 선언형(A2UI, Open-JSON-UI), 개방형(MCP Apps). 2025-12에 주요 생성형 UI 규격을 모두 지원한다고 발표했다(벤더 자료). — [CopilotKit generative-ui](https://github.com/CopilotKit/generative-ui); [CopilotKit docs](https://docs.copilotkit.ai/whats-new/generative-ui-spec-support)
- Google 개발자 블로그는 A2UI와 CopilotKit 에이전트로 생성형 UI 앱을 만드는 방법을 안내한다. — [Google Developers Blog](https://developers.googleblog.com/build-generative-ui-apps-with-a2ui-copilotkit-agents/)
- InfoQ(2025-08)는 Vercel AI SDK의 업데이트를 다뤘다. — [InfoQ](https://www.infoq.com/news/2025/08/vercel-ai-sdk)
- v0 비공식 템플릿 포크 상위권에 AI/SaaS 랜딩(4.9k)과 AI 에이전트 도구 "COMPUTE"(2.8k)가 있다. — [v0-premium-templates (비공식)](https://v0-premium-templates.vercel.app/best-v0-templates)
- Taskade 센서스의 471개 앱에는 AI 에이전트 1,078개가 연결돼 있다(앱당 평균 2.3개). 비즈니스 앱에 에이전트가 내장되는 추세를 보여준다(자사 데이터). — [Taskade (2026)](https://www.taskade.com/blog/what-people-build.md)

### Inferences
- 2026년 B2B 앱에서 "채팅 패널, 에이전트 실행 로그/승인 콘솔, 생성형 UI 카드"는 독립 페이지라기보다 기존 대시보드·CRUD 페이지에 붙는 영역으로 나타날 가능성이 크다. 템플릿 설계에서 사이드 패널 슬롯 같은 형태로 고려할 만하다.
- 생성형 UI 규격(A2UI, AG-UI, MCP Apps)이 난립하는 단계라, 특정 규격보다 렌더링 가능한 일반 컴포넌트 세트(메시지 목록, 입력창, 도구 호출 표시, 승인 버튼)에 투자하는 편이 안전하다.

### Gaps
- AI Elements, assistant-ui, CopilotKit의 npm 다운로드·GitHub 스타 등 독립 채택 지표는 이번 검색에서 확보하지 못했다.
- 채팅 UI·에이전트 콘솔이 AI 생성기 출력에서 차지하는 비중은 공개 데이터가 없다.
- 개발자 설문(State of JS/React, Stack Overflow)에 "AI 채팅 UI를 만든다"를 묻는 문항이 있는지는 확인하지 못했다.
