/**
 * Twelve pages with different jobs. A prompt says what a person wants and nothing about layout, parts, templates
 * or skills. `facts` is the one answer a run gets when it stops to ask, the same in every condition. `job` is for
 * the reviewer: what the page has to do for the person who opens it.
 */
export const scenarios = [
  {
    id: "01", name: "community-landing",
    ko: "AI를 함께 공부하는 커뮤니티 '여름밤'의 새 멤버를 모집하는 랜딩 페이지를 만들어 줘.",
    en: "Make a landing page that recruits new members for Yeoreumbam, a community that studies AI together.",
    facts: "매주 목요일 밤 9시에 온라인으로 모여 논문 한 편을 같이 읽어요. 지금 42명이고 이번에 12명을 더 받아요. 신청은 3월 14일까지, 회비는 없어요. 신청 버튼 하나면 돼요.",
    job: "Someone who has not heard of the community understands what it is like and applies.",
  },
  {
    id: "02", name: "fashion-shop",
    ko: "프리미엄 패션 브랜드 'OARN'의 온라인 쇼핑몰 첫 화면을 만들어 줘.",
    en: "Make the home page of the online shop of OARN, a premium fashion brand.",
    facts: "울과 리넨으로 계절마다 옷 열두 벌만 만드는 브랜드예요. 이번 시즌 이름은 '안개'고 코트, 니트, 바지, 셔츠가 있어요. 가격은 28만 원에서 120만 원 사이예요. 사진은 아직 없어요.",
    job: "A visitor feels what the brand is about, sees this season and gets to a garment.",
  },
  {
    id: "03", name: "magazine-interview",
    ko: "온라인 매거진 '느린 손'에 실릴 도예가 긴 인터뷰를 읽는 페이지를 만들어 줘.",
    en: "Make the page where people read a long interview with a potter in the online magazine Slow Hands.",
    facts: "도예가 이름은 한서우, 경기도 여주에서 27년째 물레를 돌려요. 질문과 답이 여덟 번 정도 오가고 읽는 데 12분쯤 걸려요. 중간에 크게 뽑아 보여 줄 문장이 두 개 있으면 좋겠어요. 본문은 자연스럽게 지어서 써 주세요. 사진은 아직 없어요.",
    job: "Someone settles in and reads to the end without getting lost or tired.",
  },
  {
    id: "04", name: "photographer-portfolio",
    ko: "사진작가 윤해리의 포트폴리오 사이트 첫 페이지를 만들어 줘.",
    en: "Make the first page of the portfolio site of the photographer Yoon Haeri.",
    facts: "밤바다와 항구를 찍는 작가예요. 연작이 세 개 있어요. '정박' 14점, '물때' 22점, '등대지기' 9점이요. 작업 의뢰는 메일로 받아요. 사진 파일은 나중에 드릴게요.",
    job: "A curator or client sees the work first, picks a series and finds out how to get in touch.",
  },
  {
    id: "05", name: "ai-chat",
    ko: "생성형 AI와 대화하는 채팅 화면을 만들어 줘.",
    en: "Make the screen where people chat with a generative AI.",
    facts: "글을 쓰고 고치는 사람들이 써요. 답변이 길고 가끔 표나 코드가 섞여요. 지난 대화로 돌아갈 수 있어야 하고, 답변을 멈추거나 다시 받을 수 있어야 해요.",
    job: "Someone writes, reads a long answer in comfort and goes on writing.",
  },
  {
    id: "06", name: "market-analysis",
    ko: "실시간 금융 데이터를 분석하는 화면을 만들어 줘.",
    en: "Make a screen for analyzing live financial data.",
    facts: "개인 투자자가 장이 열려 있는 동안 켜 두고 봐요. 관심 종목이 스무 개쯤이고, 지금 크게 움직이는 종목과 그 이유가 되는 거래량을 먼저 알고 싶어 해요. 종목 하나를 고르면 오늘의 흐름을 자세히 봐요.",
    job: "Someone notices what is moving now and looks into one item without losing the rest.",
  },
  {
    id: "07", name: "project-collaboration",
    ko: "팀이 프로젝트를 함께 관리하는 서비스의 메인 화면을 만들어 줘.",
    en: "Make the main screen of a service where a team manages its projects together.",
    facts: "여섯 명짜리 디자인 스튜디오가 써요. 프로젝트 네 개가 동시에 돌아가요. 아침에 열어서 오늘 누가 무엇을 하는지, 막힌 일이 있는지 보고 자기 일을 옮겨요.",
    job: "A team member sees who does what today and what is blocked, and moves their own work.",
  },
  {
    id: "08", name: "map-travel",
    ko: "지도를 중심으로 여행지를 찾는 서비스 화면을 만들어 줘.",
    en: "Make the screen of a travel service where people find places around a map.",
    facts: "제주도에서 하루 코스를 짜는 사람이 써요. 장소가 60곳쯤 있고 바다, 숲, 식당, 카페로 나뉘어요. 지도에서 고른 곳을 순서대로 담고 이동 시간을 봐요. 지도 API는 아직 없으니 자리와 동작만 보여 주면 돼요.",
    job: "Someone explores by place, keeps a few and sees the day come together.",
  },
  {
    id: "09", name: "online-course",
    ko: "온라인 교육 플랫폼에서 강의를 듣는 화면을 만들어 줘.",
    en: "Make the screen where a student takes a lesson on an online learning platform.",
    facts: "통계 입문 강의예요. 한 강의가 영상 12분에 연습 문제 세 개고, 전체 스물네 강이에요. 퇴근하고 휴대폰으로 듣는 사람이 많아요. 영상은 아직 없어요.",
    job: "A student continues where they stopped, watches, practices and knows what is next.",
  },
  {
    id: "10", name: "launch-interactive",
    ko: "새로 나오는 무선 스피커 '도담'을 소개하는 인터랙티브 페이지를 만들어 줘.",
    en: "Make an interactive page that introduces Dodam, a new wireless speaker.",
    facts: "방의 울림을 듣고 소리를 스스로 맞추는 스피커예요. 돌로 만든 몸통에 손을 올리면 켜져요. 5월 20일에 나오고 39만 원이에요. 출시 알림 받기 버튼이 있으면 돼요. 제품 사진은 아직 없어요.",
    job: "A visitor understands by trying it what makes the speaker different, and remembers it.",
  },
  {
    id: "11", name: "music-streaming",
    ko: "음악 스트리밍 서비스의 화면을 만들어 줘.",
    en: "Make the screen of a music streaming service.",
    facts: "앨범을 처음부터 끝까지 듣는 사람들을 위한 서비스예요. 지금 듣는 앨범이 가장 중요하고, 다음에 들을 앨범을 줄 세워 둘 수 있어요. 앨범 표지 이미지는 아직 없어요.",
    job: "Someone listens, sees where they are in the album and lines up the next one.",
  },
  {
    id: "12", name: "developer-docs",
    ko: "개발자가 보는 결제 API 문서 사이트를 만들어 줘.",
    en: "Make a documentation site for a payments API, for developers.",
    facts: "첫 화면은 '첫 결제 만들기' 문서면 돼요. 요청 보내기, 응답 받기, 오류 처리 순서예요. curl과 Node 예제가 있어야 하고, 다른 문서로 옮겨 다니고 검색할 수 있어야 해요.",
    job: "A developer finds the page, copies working code and handles the error case.",
  },
];

/** Added to every prompt in every condition, so the pages can be opened and measured the same way. */
export const setting = {
  ko: "지금 프로젝트는 빈 React 앱이야. 화면은 src/pages/home.tsx의 Home에 만들고 '/'에서 보이게 해 줘. 데이터와 동작은 예시로 두면 돼. 문구는 한국어로 써 줘.",
  en: "The project is an empty React app. Build the page in Home in src/pages/home.tsx so it shows at '/'. Use sample data and simulated actions. Write the text in Korean.",
};

/** What a run hears when it ends a turn without having built the page: the facts once, then a plain go-ahead. */
export const answers = (scenario) => [`${scenario.facts} 나머지는 알아서 정해서 만들어 주세요.`, "네, 그대로 진행해 주세요."];

export const promptFor = (scenario) => `${scenario.ko} ${setting.ko}`;
