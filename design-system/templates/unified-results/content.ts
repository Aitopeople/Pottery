import type { Format } from "@/lib/format";

export interface SearchKind {
  id: string;
  label: string;
  icon: "folder" | "document" | "task";
}
export interface SearchRecord {
  id: string;
  kind: string;
  title: string;
  path: string;
  summary: string;
}
export interface SearchContent {
  title: string;
  placeholder: string;
  searchLabel?: string;
  kinds: readonly SearchKind[];
  records: readonly SearchRecord[];
}

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): SearchContent => ({
  title: f.text({ en: "Search workspace", ko: "워크스페이스 검색" }),
  placeholder: f.text({ en: "Search", ko: "전체 검색" }),
  searchLabel: f.text({ en: "Search all types", ko: "전체 검색" }),
  kinds: [
    { id: "project", label: f.text({ en: "Projects", ko: "프로젝트" }), icon: "folder" },
    { id: "doc", label: f.text({ en: "Documents", ko: "문서" }), icon: "document" },
    { id: "task", label: f.text({ en: "Tasks", ko: "작업" }), icon: "task" },
  ],
  records: [
    {
      id: "1", kind: "project",
      title: f.text({ en: "Design week", ko: "디자인 위크" }),
      path: f.text({ en: "Studio / Events", ko: "스튜디오 / 행사" }),
      summary: f.text({ en: "Posters, signs and the programme for the exhibition.", ko: "전시 포스터와 안내 표지, 행사 프로그램을 준비해요." }),
    },
    {
      id: "2", kind: "doc",
      title: f.text({ en: "Exhibition guide", ko: "전시 안내서" }),
      path: f.text({ en: "Design week / Visitor experience", ko: "디자인 위크 / 관람 안내" }),
      summary: f.text({ en: "Opening hours, directions and accessible entrances.", ko: "관람 시간과 오시는 길, 휠체어로 이용할 수 있는 출입구를 안내해요." }),
    },
    {
      id: "3", kind: "task",
      title: f.text({ en: "Review poster proofs", ko: "포스터 교정본 검토" }),
      path: f.text({ en: "Design week / Print", ko: "디자인 위크 / 인쇄물" }),
      summary: f.text({ en: "Check the dates on both language editions before printing.", ko: "인쇄 전에 두 언어로 된 포스터의 행사 날짜를 확인하세요." }),
    },
    {
      id: "4", kind: "doc",
      title: f.text({ en: "Photo selection", ko: "사진 선별 기준" }),
      path: f.text({ en: "Editorial / Winter issue", ko: "편집실 / 겨울호" }),
      summary: f.text({ en: "Check the crop and credit for each cover image.", ko: "표지 사진마다 잘리는 부분과 작가 표기를 확인하세요." }),
    },
    {
      id: "5", kind: "task",
      title: f.text({ en: "Share the interview draft", ko: "인터뷰 초안 공유" }),
      path: f.text({ en: "Editorial / Winter issue", ko: "편집실 / 겨울호" }),
      summary: f.text({ en: "Send the interviewee a copy for review.", ko: "인터뷰한 분에게 초안을 보내 검토를 요청하세요." }),
    },
  ],
});
