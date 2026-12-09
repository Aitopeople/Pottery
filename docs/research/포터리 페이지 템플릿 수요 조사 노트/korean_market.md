# 한국 시장 B2B/어드민/백오피스 화면 특성 (Korean market specifics for back-office page templates)

> 조사 범위: 웹 백오피스/어드민/SaaS. 도구 호출 약 20회. 1차 출처(카카오 비즈니스 가이드, 카카오 우편번호 가이드, 공공데이터포털, 토스 공식 글, 우아한형제들 기술블로그, 채널톡 기반 고객 공지)를 우선 사용했고, 셀러 블로그나 검색 요약에서만 확인된 내용은 그렇다고 표시했다. 네이버 스마트스토어·쿠팡 윙·카페24의 공식 도움말 원문은 이번에 직접 열람하지 못했다(카페24 도움말은 403).

## 1. 한국 팀이 가장 많이 만드는 백오피스 화면 유형

### Takeaway
한국 커머스 판매자센터는 거의 같은 골격을 공유한다. **판매관리(주문 상태별 탭 → 발주/주문확인 → 발송처리 → 취소/교환/반품 클레임) + 상품관리(상품등록) + 정산관리 + 고객/회원관리**이고, 화면 대부분은 "검색 조건 패널 + 일괄 처리 버튼 + 엑셀 다운로드/업로드 + 밀도 높은 테이블"로 된 **목록 화면**이다. 사내 어드민도 규모가 크다. 토스페이먼츠에는 레거시 어드민 화면이 400개 넘게 있었다고 하고, 한 개발자 노트는 사내 관리자 페이지를 "목록 페이지 수십 개의 합"이라고 표현한다. 템플릿 우선순위는 목록(검색+테이블) > 상세/처리 > 등록 폼 > 대시보드 순이 타당해 보인다.

### Cited Findings
- **카카오 톡스토어 판매자센터 '판매관리' 메뉴 구성:** 통합 주문 관리 / 배송상품 발송관리 / 이용권·e쿠폰 발송관리 / 취소요청관리 / 교환 관리 / 반품 관리 — [카카오비즈니스 가이드: 주문관리](https://kakaobusiness.gitbook.io/main/tool/talkstore/orders)
- **주문 상태 코드:** 202 배송요청 → 301 배송준비중 → 304 배송중 → 305 배송완료 → 601 구매결정. "결제완료/배송요청/준비" 같은 상태 묶음 조회 옵션도 있다. 클레임은 요청/진행/완료 3단계다 — [카카오비즈니스 가이드](https://kakaobusiness.gitbook.io/main/tool/talkstore/orders)
- **검색 조건 패널 필드(통합 주문 관리):**
  - 기간 기준을 고른 뒤 기간을 입력한다(주문일 / 배송 처리일자 / 이용권 처리일자).
  - 유형: 전체 / 배송상품 / 이용권.
  - 구매자·수령인: 구매자 전화번호, 수령인 핸드폰, 수령인 이름.
  - 번호: 주문번호, 결제번호, 송장번호.
  - 상품: 채널상품번호, 판매자상품번호, 브랜드명.
  - **주문번호는 쉼표로 여러 개를 한 번에 조회할 수 있다.**
  - 배송상품 화면은 배송방법(택배/직배송/방문수령/퀵서비스)으로도 거른다.
  
  출처: [카카오비즈니스 가이드](https://kakaobusiness.gitbook.io/main/tool/talkstore/orders)
- **일괄 처리 액션:**
  - 주문확인(202→301), 품절취소요청, 배송지연안내를 복수 선택해 처리한다.
  - 수동발송처리: 택배사를 일괄 적용하고 송장번호를 입력한다.
  - 엑셀 일괄발송, 직접배송 완료처리, 배송방법 변경.
  
  출처: [카카오비즈니스 가이드](https://kakaobusiness.gitbook.io/main/tool/talkstore/orders)
- **쿠팡 윙 메뉴(셀러 블로그 기준, 공식 문서 아님):**
  - 상품관리 → 상품등록.
  - 정산 → 정산현황. 정산 주기는 월정산/주정산/빠른정산 중 고른다.
  - 주문관리 → 반품/교환/취소 → "반품 처리하기". 입고 확인을 하면 상태가 '입고완료'로 바뀐다.
  
  출처: [windly 블로그 검색 요약](https://windly.cc/blog/coupangwing-return-management-seller-guide), [채널톡 docs(oms_refundy) 쿠팡 취소·반품](https://docs.channel.io/oms_refundy/ko/articles/42-%EC%BF%A0%ED%8C%A1-%EC%B7%A8%EC%86%8C%EB%B0%98%ED%92%88-%EC%B2%98%EB%A6%AC%ED%95%98%EA%B8%B0-93c98e1a)
- **네이버 스마트스토어 메뉴(셀러 블로그 검색 요약, 공식 문서 아님):**
  - 판매자센터 → 정산관리 → 빠른정산, 판매관리 → 구매확정 내역 같은 경로가 있다.
  - 정산은 구매확정일 +1영업일이다.
  - 자동 구매확정 시점: 배송추적이 되면 배송완료 후 8일째, 안 되면 발송처리 후 28일째.
  
  출처: [i-boss 셀러 글](https://www.i-boss.co.kr/ab-6141-71243). 원문을 직접 열람하지는 않았다.
- **배민 커머스 어드민 구성:** 2022년 초 **운영자 어드민**과 **셀러오피스(판매자용)** 두 웹 어드민을 새로 구축했다. 처음에는 디자인 시스템 수준의 라이브러리가 없어 공통 UI를 프로젝트마다 복사해 썼다. 이후 모노레포 패키지(base/core 레이어)로 묶고, react-hook-form 기반 Form 컴포넌트를 추가했다 — [우아한형제들 기술블로그: 커머스 어드민 개발기](https://techblog.woowahan.com/15084/)
- **토스 어드민 규모와 구조:**
  - 토스페이먼츠 어드민 프로덕트 팀 글: 레거시 어드민 화면이 400개 넘게 있었고, 6개월 안에 이관해야 했다. 이 글은 공통 디자인 시스템(TDS)만으로는 계열사 요구를 담기 어려워 별도의 "프로덕트 시스템"이 필요했다고 설명한다 — [요즘IT: 바퀴 대신 로켓 만들기 (1)](https://yozm.wishket.com/magazine/detail/2933). 검색 요약으로만 확인했다.
  - 토스 SLASH 23 세션 'Server-driven UI로 토스의 마지막 어드민 만들기'는 민감 고객정보를 다루는 어드민을 안전하고 편리하게 개발하는 방법을 다뤘다. 개인정보는 고객 동의 후에만 처리하고, 접근권한을 분리해 개발자는 자기 영역 데이터만 볼 수 있다 — [SLASH 23 A1-2](https://toss.im/slash-23/session-detail/A1-2)
- **토스 대출 어드민 'Loan Manager'의 '대출 사전거절조건':**
  - AND/OR 로직을 조합하는 조건 빌더 UI다.
  - 문제: 조건 설정 결과를 확신하기 어려웠고, 자연어 요약에 지나치게 의존했다. 필드 조작이 어려워 등록할 때마다 VOC가 반복됐다.
  - 해결: 자연어 피드백의 정확도를 높이고, "무엇을 바꿨는지"와 "어떤 결과가 나오는지"를 직관적으로 연결했다. 이후 VOC가 크게 줄었다.
  
  출처: [토스 커리어: TPD 인터뷰](https://toss.im/career/article/41701)
- **토스 사내 도구 예:** 공문 발급, 계약 관리, 법무 검토, 비바매니저(고객 정보 관리 시스템) — [토스피드: 인터널 사일로 인터뷰](https://toss.im/tossfeed/article/toss-internalsilo-interview). 검색 요약으로만 확인했다.
- **HR SaaS flex:**
  - 필수 기본 플랜인 Core HR: 구성원 인사·개인정보 관리, 맞춤형 전자결재 문서, 결재선 정책 설정 — [flex 가격 정책 도움말](https://intercom.help/flex_team_document/ko/articles/11629702-flex-가격-정책-플렉스-성과관리-비용관리-core-hr-급여정산-등-구독-플랜에-어떤-기능이-포함되어있나요)
  - 그 밖에 주 52시간 근태관리, 연차 자동화, 구성원 데이터와 연동된 전자계약이 있다 — [App Store: flex](https://apps.apple.com/KR/app/id1535757707)
  - 근태·급여정산·전자계약·전자결재·인사평가·채용·목표관리를 한 플랫폼에서 처리한다 — [데모데이 분석 기사](https://demoday.co.kr/funding/insights/42)
- **정산 조회의 다운로드 축:** 파트너사별·옵션별 정산 현황을 다운로드한다 — [캐시딜 파트너 가이드: 정산](https://docs.channel.io/cashdeal/ko/articles/%EC%A0%95%EC%82%B0-7175895a)
- **사내 관리자 UI의 본질:** "사내 관리자 페이지는 숫자로 보면 목록 페이지 수십 개의 합"이다. 그래서 목록 테이블을 단일 컴포넌트에 모으는 패턴(ResourceTable SSOT)을 제안한다 — [codingstairs 노트: 관리자 UI ResourceTable SSOT 패턴](https://codingstairs.duckdns.org/notes/frontend/15-admin-table-ssot). 개인 기술 노트다.

### Inferences
- 커머스 판매자센터 템플릿에는 **상태 탭(또는 상태 칩) + 상태별 카운트**가 있는 주문 목록이 핵심이다. 상태가 단계적으로 바뀌기 때문에(주문확인 → 발송 → 구매확정 → 정산) **선택 행 일괄 상태 변경**과 **상태 전이 버튼 노출 규칙**이 필요하다.
- 우선 지원할 페이지 템플릿 후보:
  1. 주문/클레임 목록(검색 패널 + 상태 탭 + 일괄 처리 + 엑셀)
  2. 상품 등록·수정 폼(긴 섹션형 폼)
  3. 정산 내역(기간 선택 + 합계 요약 + 지급 상태 + 엑셀)
  4. 회원/구성원 목록과 상세(마스킹 포함)
  5. 공지/게시판 관리(목록 + 에디터)
  6. 쿠폰/프로모션 등록(기간, 조건, 대상)
  7. 대시보드(오늘의 할 일 카운트. "신규주문 N건, 발송지연 N건" 류)
  8. 조건 빌더(AND/OR) — 토스 Loan Manager 사례
- 배민과 토스 사례 모두 "공통 디자인 시스템만으로 어드민 수요를 못 덮어 별도 레이어를 만들었다"는 공통 서사가 있다. 어드민용 상위 템플릿·패턴에 대한 수요가 실재한다는 신호다.

### Gaps
- 네이버 스마트스토어·쿠팡 윙·카페24·고도몰·카카오톡 채널 관리자센터의 **공식** 메뉴 트리는 이번에 1차 출처로 확인하지 못했다. 공식 도움말 사이트는 로그인을 요구하거나 403을 반환했다.
- 시프티(근태), 채널톡(CRM/상담 인박스), 예약관리(네이버 예약 등) 화면 구성은 조사하지 못했다.
- 화면 유형별 빈도(어떤 화면이 몇 %인지)를 보여 주는 정량 자료는 찾지 못했다.

## 2. 한국 특화 UI 요구사항

### Takeaway
한국 어드민에 고유하게 필요한 요소는 여섯 가지다. **카카오(다음) 우편번호 서비스 기반 주소 입력**(우편번호+기본주소 자동 채움 → 상세주소 수동 입력), **사업자등록번호 10자리 + 국세청 상태조회**, **개인정보 마스킹과 권한별 열람 제한**, **개인정보 포함 엑셀 다운로드 시 사유 입력 + 파일 비밀번호(AES-256)**, **엑셀 일괄 업로드와 실패 건 리포트**, **한글 IME 조합 중 Enter 처리**. 금액은 원 단위 쉼표와 만·억 축약이 함께 쓰인다.

### Cited Findings
**주소 검색(우편번호)**
- 카카오 우편번호 서비스는 **API 키가 필요 없고, 사용량 제한 없이 상업적 용도도 무료**다. 하단 로고를 가리거나 스크립트를 수정하면 제약이 생길 수 있다 — [카카오 우편번호 서비스 가이드](https://postcode.map.kakao.com/guide)
- 표시 모드는 두 가지다. 팝업 `open()`은 500×500 고정이고, 임베드 `embed(element)`는 iframe이라 레이어로 띄울 수 있다. **일부 WebView·모바일에서는 팝업이 불안정해 임베드를 권장**한다 — [카카오 우편번호 가이드](https://postcode.map.kakao.com/guide)
- 반환 필드:
  - 우편번호: `zonecode`(5자리 새 우편번호)
  - 주소: `address`, `roadAddress`(도로명), `jibunAddress`(지번), `userSelectedType`(R/J)
  - 건물: `buildingName`, `apartment`(Y/N)
  - 행정구역: `sido`, `sigungu`, `bcode`, `bname`
  - 영문: `roadAddressEnglish`
  - `autoRoadAddress`/`autoJibunAddress`는 "예상 주소"로 표시하라고 권한다.
  
  출처: [카카오 우편번호 가이드](https://postcode.map.kakao.com/guide)
- 입력 패턴: 상세주소는 별도 입력란으로 두고, 검색이 끝나면 커서를 상세주소로 옮긴다. 참고항목(법정동명, 공동주택 건물명)은 도로명 주소를 선택했을 때만 괄호로 붙인다. 6자리 구우편번호는 더 이상 업데이트되지 않는다 — [카카오 우편번호 가이드](https://postcode.map.kakao.com/guide)

**사업자등록번호**
- 국세청의 '사업자등록정보 진위확인 및 상태조회 서비스'가 공공데이터포털에서 무료(개발계정)로 제공된다. REST 방식이고 JSON/XML을 지원한다. 데이터는 30분 주기로 갱신되며, 신규 개업자는 1~2일 걸린다 — [공공데이터포털 15081808](https://www.data.go.kr/data/15081808/openapi.do)
- 조회 항목은 운영상태(계속/휴업/폐업), 과세유형, 폐업일자, 진위여부다. 한 번에 100건까지 조회할 수 있다는 설명은 제3자 자료에만 있다 — [공공데이터포털](https://www.data.go.kr/data/15081808/openapi.do), [alchera 블로그](https://www.alchera.ai/resource/blog/ekyb-business-number-lookup-api-signup-flow)
- 실무 권장: 하이픈과 공백을 제거해 10자리 숫자로 정규화한 뒤 서버로 보낸다 — [alchera 블로그](https://www.alchera.ai/resource/blog/ekyb-business-number-lookup-api-signup-flow)

**개인정보 마스킹과 권한**
- 개인정보의 안전성 확보조치 기준(개인정보보호위원회 고시, 개인정보보호법 제29조 근거):
  - 접근권한 관리와 권한 부여·변경·말소 기록을 요구한다.
  - 화면·종이·파일로 출력할 때는 용도를 특정하고 최소 항목만 출력해야 한다(제12조 출력·복사 시 안전조치).
  
  출처: [위키독스 요약](https://wikidocs.net/264634), [CIO 기사](https://www.cio.com/article/3523249/)
  - 개정 시점은 자료마다 다르다(2025-10-31 시행 개정 / 2026-07-01 개정 언급). 현행 조문은 법제처에서 확인해야 한다 — [byline.network](https://byline.network/2025/10/31-281/), [법률신문](https://www.lawtimes.co.kr/news/articleViewAmp.html?idxno=228195)
- 실제 SaaS 사례(KOS 병원 솔루션, 2026-11-05 공지):
  - 직무별로 마스킹하는 항목: 연락처, 보조연락처, 이메일, 주민등록번호, 외국인등록번호, 여권번호, 주소, SNS 계정.
  - 항상 노출하는 항목: 이름, 생년월일, 성별, 차트번호.
  - 조회 권한이 없는 직원은 열람·수정이 막히고, 전화 걸기나 메시지 버튼 같은 연관 기능도 비활성화된다.
  
  출처: [채널톡 docs: KOS 개인정보 마스킹](https://docs.channel.io/kos-solution-new/ko/articles/20261105--%EA%B0%9C%EC%9D%B8%EC%A0%95%EB%B3%B4-%EB%A7%88%EC%8A%A4%ED%82%B9--dca099bd)
- 카카오 톡스토어에서는 **주문확인 전에는 수령인 정보를 볼 수 없고 엑셀 다운로드도 할 수 없다.** 상태에 따라 개인정보 노출을 제어하는 사례다 — [카카오비즈니스 가이드](https://kakaobusiness.gitbook.io/main/tool/talkstore/orders)

**엑셀 다운로드/업로드**
- 캐시딜 파트너 어드민(2026-02-05부터):
  - 개인정보가 포함된 파일을 내려받으려면 **사유 작성과 엑셀 비밀번호 설정이 필수**이고, 비밀번호가 없으면 다운로드가 막힌다.
  - 근거로 개인정보보호법과 KISA ISMS 인증 기준을 들고, AES-256 암호화를 쓴다(Bandizip/7-Zip 권장).
  
  출처: [채널톡 docs: 캐시딜 개인정보 포함 파일 다운로드](https://docs.channel.io/cashdealupdates/ko/articles/20260205-%EA%B0%9C%EC%9D%B8%EC%A0%95%EB%B3%B4-%ED%8F%AC%ED%95%A8-%ED%8C%8C%EC%9D%BC-%EB%8B%A4%EC%9A%B4%EB%A1%9C%EB%93%9C-%EC%8B%9C-%EC%82%AC%EC%9C%A0-%EC%9E%91%EC%84%B1-%EB%B0%8F-%EC%95%94%ED%98%B8%ED%99%94-%EA%B8%B0%EB%8A%A5-%EC%98%A4%ED%94%88-%EC%95%88%EB%82%B4-7bbd443c)
- 카페24 통합 엑셀: 파일을 요청할 때 비밀번호 사용을 권장하고, 다운로드할 때 그 비밀번호를 입력한다 — [카페24 도움말(검색 요약)](https://support.cafe24.com/hc/ko/articles/7750541661465). 원문은 403이라 생성 요청이 비동기인지, 만료 기한이 있는지는 확인하지 못했다.
- 카카오 톡스토어:
  - 다운로드: 전체/선택 다운로드를 고르고, 파일명은 `년-월-일_시-분-초.xlsx` 형식이다.
  - 업로드: 엑셀 일괄발송으로 송장을 등록하고, **실패 건은 결과 팝업에 표시되며 실패 사유가 담긴 파일을 내려받을 수 있다.** 실패 건을 뺀 나머지는 정상 처리된다(부분 성공).
  - 필수 열: 주문번호, 배송방법, 택배사코드, 송장번호, 수령인명. 송장이 없는 배송 방식은 "0"을 넣는다.
  - 수정 흐름: 선택 다운로드 → 수정 → 재업로드.
  
  출처: [카카오비즈니스 가이드](https://kakaobusiness.gitbook.io/main/tool/talkstore/orders)

**한글 입력(IME)**
- 한글 조합 중 Enter를 누르면 keydown이 조합 확정과 제출로 두 번 처리된다. 그래서 검색 제출, 채팅 전송, 자동완성 선택이 중복되거나 마지막 글자만 전송된다. 해결책은 `event.isComposing`(React에서는 `e.nativeEvent.isComposing`)을 확인하거나 compositionstart/end 플래그를 쓰는 것이다 — [witch-next-blog](https://witch-next-blog.vercel.app/en/posts/fix-input-double-enter-issue), [velog: Composition Event](https://velog.io/@alirz-pixel/html-Composition-Event-IME-문제), [velog: 엔터 시 끝 글자만 전송](https://velog.io/@chichi2/%EC%97%94%ED%84%B0%ED%82%A4%EC%98%A4%EB%A5%98%ED%95%B4%EA%B2%B0%ED%95%98%EA%B8%B0)
- 한국어 IME와 자동완성 드롭다운 깜빡임 문제가 Firefox 버그로 보고됐다. 브라우저나 OS에 따라 isComposing 값이 기대와 다를 수 있다(Windows 11 새 MS IME의 중복 입력 등) — [Mozilla Bugzilla 1542228](https://bugzilla.mozilla.org/show_bug.cgi?id=1542228), [WordPress Trac 45371](https://core.trac.wordpress.org/ticket/45371), [extrememanual](https://extrememanual.net/59564)

**금액 표기**
- 큰 수는 만(10,000) 단위로 끊어 읽는다(1,250,000 → 125만) — [seoulstart 숫자 변환 도구](https://seoulstart.com/ko/tools/korean-numbers)
- 맞춤법상 본문에서는 "1,000만 원", "10억 원"처럼 띄어 쓴다. 증서류에서는 변조 방지를 위해 붙여 쓰는 관례가 있다 — [wikidocs](https://wikidocs.net/102987)
- 견적서·계약서처럼 금액을 글자로 쓸 때는 "일금 ○○원정"이라는 별도 규칙이 있다 — [bizforms](https://www.bizforms.co.kr/guide/list/aiquote/aiquote003.asp)

### Inferences
- 템플릿과 컴포넌트에 넣을 한국 특화 항목:
  1. `AddressField`(우편번호 + 기본주소 읽기 전용 + 상세주소 + "주소 검색" 버튼. 임베드 레이어 권장)
  2. `BusinessNumberField`(`000-00-00000` 마스크, 10자리 정규화, 상태조회 결과 배지: 계속/휴업/폐업)
  3. `MaskedText`(필드 타입별 마스킹. "보기" 클릭 시 권한 확인, 사유 입력, 열람 로그)
  4. 엑셀 다운로드 다이얼로그(범위 전체/선택/검색결과, 컬럼, 개인정보 포함 시 사유 + 비밀번호)
  5. 엑셀 업로드 다이얼로그(양식 다운로드 → 업로드 → 성공 N건 / 실패 N건 → 실패 사유 파일 다운로드)
  6. 검색 입력 전반의 IME 안전 Enter 처리
- 휴대폰 번호(010-XXXX-XXXX)는 하이픈 자동 삽입 입력, 날짜는 `YYYY.MM.DD` 또는 `YYYY-MM-DD`와 빠른 기간 프리셋(오늘/1주일/1개월/3개월)이 한국 어드민 관행이다. 다만 이번 조사에서 근거 출처는 확보하지 못했다(Gaps 참고).
- 한국 어드민에서 엑셀은 "내보내기" 버튼 하나가 아니라 **일괄 처리 수단(업로드 → 대량 상태 변경)**이다. 따라서 업로드 결과 리포트(부분 성공)는 필수 패턴이다.

### Gaps
- 본인인증(휴대폰 PASS, 통신사 인증), 약관 동의 UI(전체 동의 + 필수/선택 구분)는 주로 소비자 가입 흐름이라 어드민 관점의 1차 출처를 찾지 못했다. 어드민에서는 사업자 회원가입이나 관리자 2차 인증 정도로만 나타날 것으로 추정한다(미검증).
- 표시 제한 마스킹의 구체 규칙(이름 가운데 글자, 휴대폰 가운데 4자리 등)을 정한 **공식 고시 조문**은 찾지 못했다. 업계 관행으로 알려져 있지만 출처가 없다.
- 날짜 형식, 기간 프리셋, 휴대폰 입력 마스크에 대한 한국 디자인 시스템의 공식 가이드는 찾지 못했다.
- 카페24·스마트스토어의 비동기 엑셀 생성(요청 → 생성 완료 → 다운로드 내역, 만료) 흐름은 원문 접근 실패로 확인하지 못했다.
- 한국 어드민의 "밀도 높은 테이블 선호"를 뒷받침하는 정량·정성 자료는 찾지 못했다. 카카오 가이드의 다수 필드 검색 패널과 일괄 처리 구조가 간접 근거다.

## 3. 한국 디자인 시스템·라이팅 가이드의 지침

### Takeaway
토스(TDS), 당근(SEED) 등 공개된 한국 디자인 시스템은 **소비자 앱 중심**이고, 공개된 어드민 전용 가이드는 확인되지 않았다. 어드민으로 옮겨 쓸 만한 것은 토스의 **UX 라이팅 원칙**(해요체로 통일, 불필요한 단어 빼기, 버튼 라벨 규칙)과 SEED의 **CLI로 컴포넌트를 프로젝트에 복사하는 레지스트리 방식**(Pottery와 같은 배포 모델)이다.

### Cited Findings
- 토스 UX 라이팅:
  - 원칙은 A/B 테스트 결과를 바탕으로 만들었고, 목표는 전 제품의 보이스톤을 통일하는 것이다.
  - **'잡초 뽑기'**: 문장 안에서 기능하지 않는 단어를 제거한다.
  - 에러 상황에서는 사용자의 불쾌감을 최소화하는 것을 지향한다.
  
  출처: [토스피드: UX Writing 인터뷰](https://toss.im/tossfeed/article/uxwriter-interview)
- TDS 컴포넌트에 내장된 라이팅 규칙:
  - 바텀시트 제목은 한 줄.
  - 단일 CTA는 "~하기".
  - 화면 전환 버튼은 "확인"/"다음".
  - **버튼이 둘일 때 취소 버튼에 "취소"를 쓰지 않고 "닫기"나 "다음에"를 쓴다.**
  - 이 규칙들을 컴포넌트에 넣어 별도 가이드를 찾지 않아도 되게 했다.
  
  출처: [토스피드: UX Writing 인터뷰](https://toss.im/tossfeed/article/uxwriter-interview)
- 토스는 모든 문구를 '해요체'로 통일한 것으로 알려져 있고, "돈 보냈어요" 같은 어투가 금융앱의 기본 문법이 됐다는 평가가 있다 — [ditoday: 토스 10년](https://ditoday.com/?p=151644)
  - 한 연구는 핀테크 서비스가 '하십시오체'와 '해요체'를 섞어 쓰고 있으며, 격식체 사용이 심리적 거리와 만족도에 영향을 준다고 본다 — [koreascience 논문](https://koreascience.kr/article/JAKO202322957621664.pdf)
  - 반론: 친근한 단순화가 위험 정보를 가린다는 비판이 있다(예: 미수거래를 '외상'으로 바꿔 부름) — [ditoday](https://ditoday.com/?p=151644)
- 토스 디자인 시스템 운영의 페인포인트:
  - 시스템 산출물이 늘면서 공지와 가이드라인도 많아져, 제품팀이 정보를 제때 흡수하기 어려웠다.
  - 시스템팀의 과제가 제품팀 우선순위에 밀렸다.
  
  출처: [토스 커리어: TPD 인터뷰](https://toss.im/career/article/41701)
- TDS 'Code Component'는 디자이너가 쓰는 디자인 요소이자 개발자가 쓰는 실제 코드 그 자체로 만들어, 디자인과 코드를 일치시킨다 — [토스 SLASH/디자인 컨퍼런스 검색 요약](https://toss.im/tossfeed/article/toss-design-conference)
- 당근 SEED:
  - 하나의 토큰 소스로 React, iOS, Android, Lynx를 지원하고 Figma와 연동된다.
  - `@seed-design/react`(스타일드)와 `@seed-design/react-headless`로 나뉜다.
  - **CLI로 컴포넌트를 프로젝트 코드에 복사하는 레지스트리 방식**을 쓰며, node_modules가 아니라 프로젝트 코드라서 자유롭게 고칠 수 있다.
  - llms.txt 인덱스를 제공한다(seed-design.io/react/llms.txt).
  
  출처: [GitHub daangn/seed-design](https://github.com/daangn/seed-design), [파이토치 한국 사용자 모임 소개글](https://discuss.pytorch.kr/t/seed-llms-txt-mcp-ai/11462)
- SEED는 2026년 7월 리브랜딩과 함께 새 웹사이트를 공개했다. 설명으로는 "기초 요소부터 컴포넌트, 인터랙션, 패턴까지" 연결하는 통합 디자인 언어다 — [디자인컴퍼스](https://designcompass.org/2026/07/27/daangn-seed-design-system-rebranding/), [월간 디자인](https://design.co.kr/article/169523/)
- 토스 미니앱(앱인토스) 개발자 문서에도 TDS 컴포넌트와 consumer UX 가이드가 공개돼 있다(소비자 앱용) — [앱인토스 컴포넌트](https://developers-apps-in-toss.toss.im/design/components), [consumer UX guide](https://developers-apps-in-toss.toss.im/landing-page/landing-page-en/design/consumer-ux-guide)

### Inferences
- Pottery의 ko 문자열 기본 톤은 **해요체**가 안전하다. 확인 다이얼로그 버튼 라벨에는 토스 규칙(파괴적 확인 동작은 구체적 동사, 취소는 "닫기")을 참고할 만하다. 다만 어드민은 업무 도구라 "취소"가 관행적으로 쓰이므로, 규칙으로 강제하기보다 가이드로 제시하는 편이 적절해 보인다.
- 어드민 템플릿은 국내 공개 DS가 비워 둔 영역이다. 차별화 포인트가 될 수 있다.
- SEED가 shadcn식 레지스트리와 llms.txt를 쓰는 만큼, 한국 팀은 Pottery의 배포 모델(복사형 레지스트리, AI 친화 문서)에 이미 익숙할 가능성이 높다.

### Gaps
- 카카오(Krane 등), 네이버, 라인, 배민(우아한 DS)의 공개 디자인 시스템에서 어드민·폼·테이블·빈 상태·에러 상태 가이드는 이번 조사에서 확보하지 못했다.
- 토스 UX 라이팅의 해요체 규칙 원문(예: "~되었습니다" 대신 "~했어요")은 공식 문서로 확인하지 못했다. 위 해요체 통일 내용은 기사 기반이다.
- SEED에 Table, DataGrid 같은 어드민 컴포넌트가 있는지는 확인하지 못했다(llms.txt를 열람하지 않았다).

## 4. 한국 개발자 커뮤니티의 어드민·백오피스 구축 논의와 페인포인트

### Takeaway
한국 팀의 어드민 페인포인트는 네 가지로 반복된다. **목록 페이지의 대량 반복**(검색 패널과 테이블 중복 구현), **공통 UI가 여러 레포에 흩어지는 문제**, **민감정보 접근 통제**, **레거시 어드민의 대량 이관**이다. 해결책으로는 공통 테이블과 폼 컴포넌트, 모노레포 패키지화, Server-driven UI, 코드 생성기가 쓰인다. 커뮤니티 글은 대부분 개인 회고나 구현 팁 수준이고, 체계적인 어드민 패턴 문서는 드물다.

### Cited Findings
- 배민 커머스 웹 프론트엔드의 페인포인트:
  - 멀티레포 3개에 공통 UI와 DevOps 코드가 중복됐다.
  - 한 레포의 라이브러리 변경이 버전 호환을 깨뜨렸다.
  - 프로젝트마다 컨벤션과 DX가 달랐다.
  - 빌드 없이 소스를 공유하려던 시도가 실패했다(트랜스파일되지 않은 React, pnpm의 non-flat node_modules).
  - 코드베이스가 커지며 HMR이 느려졌다.
  - 해결: 모노레포, base/core 레이어, plop 코드 생성기와 보일러플레이트 CLI, Superstruct로 런타임 API 응답 검증(dev/beta에서만).
  
  출처: [우아한형제들 기술블로그 15084](https://techblog.woowahan.com/15084/), [영문 번역 DEV.to](https://dev.to/solleedata/how-we-made-a-commerce-admin-site-dh6)
- 토스는 "고객의 중요한 정보를 다루는 어드민을 어떻게 만들어야 하는가"를 주제로 Server-driven UI 기반 어드민을 발표했다(SLASH 23) — [SLASH 23 A1-2](https://toss.im/slash-23/session-detail/A1-2)
- 토스페이먼츠에는 400개 넘는 레거시 어드민 화면이 있었고, 6개월 안에 이관해야 했다 — [요즘IT 2933](https://yozm.wishket.com/magazine/detail/2933). 검색 요약으로만 확인했다.
- 관리자 목록 페이지가 늘면 운영자와 개발자 비용이 함께 커지므로, 목록 테이블을 단일 SSOT 컴포넌트로 모으자는 제안이 있다 — [codingstairs ResourceTable SSOT](https://codingstairs.duckdns.org/notes/frontend/15-admin-table-ssot)
- velog의 공통 컴포넌트 글들:
  - 백오피스에서는 MUI, Antd 같은 서드파티 라이브러리를 쓰기도 한다고 언급한다 — [velog: 역할에 맞는 테이블](https://velog.io/@leehyunho2001/client-server-table)
  - 엑셀 내보내기를 공통 컴포넌트로 만든 사례가 있다 — [velog: 엑셀 공통 컴포넌트화](https://velog.io/@plumm/Project-엑셀-공통-컴포넌트화)
  - SheetJS로 테이블을 엑셀로 내보내는 사례가 있다 — [velog: SheetJS Excel 다운로드](https://velog.io/@gsuchoi/Javascript-SheetJS-Excel-다운로드)
- 한국형 사내 어드민 빌더(SaaS)도 존재한다(selectfromuser 등, 메뉴·쿼리 기반 관리자 화면 생성) — [selectfromuser docs](https://docs.selectfromuser.com/menus)
- 엑셀·구글시트 업무를 웹 관리자 페이지로 옮기는 외주 수요도 크몽 같은 플랫폼에 다수 있다 — [크몽 서비스 예](https://kmong.com/gig/806872)

### Inferences
- Pottery 템플릿의 가치 제안은 이 페인포인트에 직접 대응할 수 있다. 근거는 세 가지다.
  - 목록 페이지 반복에는 **검색 조건 패널 + 데이터 테이블 + 일괄 처리 바 + 엑셀 액션**을 묶은 목록 템플릿으로 대응한다.
  - 공통 UI가 흩어지는 문제에는 복사형 레지스트리로 대응한다.
  - 민감정보 통제에는 마스킹 컴포넌트와 다운로드 사유·비밀번호 다이얼로그 패턴으로 대응한다.
- 한국 백오피스에서 Ant Design 사용 비중이 높다는 인상은 있지만, 이번 조사에서 정량 근거를 확보하지는 못했다. Antd의 Form, Table, ProTable(검색 폼 + 테이블) 구성이 사실상 기준점일 수 있으므로, 경쟁·비교 대상으로 검토할 가치가 있다(미검증).

### Gaps
- 토스 기술블로그(toss.tech), 카카오(tech.kakao.com), 네이버 D2의 어드민 전용 글은 이번 검색에서 직접 확보하지 못했다.
- 커리어리와 요즘IT의 어드민 디자인 시스템 토론 글, 한국 백오피스의 UI 라이브러리 점유율(Antd/MUI/자체 DS)에 대한 설문 자료는 찾지 못했다.
- SLASH 23 SDUI 세션의 구체 내용(반복 화면 패턴, 컴포넌트 목록)은 세션 페이지에 초록만 있어 확인하지 못했다. 발표 영상이나 PDF가 필요하다.
