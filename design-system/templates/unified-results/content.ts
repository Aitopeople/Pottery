import { sample } from "@/lib/sample";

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

export const content: SearchContent = {
  title: sample({ en: "Search workspace", ko: "워크스페이스 검색" }),
  placeholder: sample({ en: "Search", ko: "전체 검색" }),
  searchLabel: sample({ en: "Search all types", ko: "전체 검색" }),
  kinds: [
    { id: "project", label: sample({ en: "Projects", ko: "프로젝트" }), icon: "folder" },
    { id: "doc", label: sample({ en: "Documents", ko: "문서" }), icon: "document" },
    { id: "task", label: sample({ en: "Tasks", ko: "작업" }), icon: "task" },
  ],
  records: [
    {
      id: "1", kind: "project",
      title: sample({ en: "Design week", ko: "디자인 위크" }),
      path: sample({ en: "Studio / Events", ko: "스튜디오 / 행사" }),
      summary: sample({ en: "Posters, signs and the programme for the exhibition.", ko: "전시 포스터와 안내 표지, 행사 프로그램을 준비해요." }),
    },
    {
      id: "2", kind: "doc",
      title: sample({ en: "Exhibition guide", ko: "전시 안내서" }),
      path: sample({ en: "Design week / Visitor experience", ko: "디자인 위크 / 관람 안내" }),
      summary: sample({ en: "Opening hours, directions and accessible entrances.", ko: "관람 시간과 오시는 길, 휠체어로 이용할 수 있는 출입구를 안내해요." }),
    },
    {
      id: "3", kind: "task",
      title: sample({ en: "Review poster proofs", ko: "포스터 교정본 검토" }),
      path: sample({ en: "Design week / Print", ko: "디자인 위크 / 인쇄물" }),
      summary: sample({ en: "Check the dates on both language editions before printing.", ko: "인쇄 전에 두 언어로 된 포스터의 행사 날짜를 확인하세요." }),
    },
    {
      id: "4", kind: "doc",
      title: sample({ en: "Photo selection", ko: "사진 선별 기준" }),
      path: sample({ en: "Editorial / Winter issue", ko: "편집실 / 겨울호" }),
      summary: sample({ en: "Check the crop and credit for each cover image.", ko: "표지 사진마다 잘리는 부분과 작가 표기를 확인하세요." }),
    },
    {
      id: "5", kind: "task",
      title: sample({ en: "Share the interview draft", ko: "인터뷰 초안 공유" }),
      path: sample({ en: "Editorial / Winter issue", ko: "편집실 / 겨울호" }),
      summary: sample({ en: "Send the interviewee a copy for review.", ko: "인터뷰한 분에게 초안을 보내 검토를 요청하세요." }),
    },
  ],
};
