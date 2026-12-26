import type { Format } from "@/lib/format";

export const searchLabel = (f: Format) => f.text({ en: "Search tasks", ko: "작업 검색" });
export const listLabel = (f: Format) => f.text({ en: "List", ko: "목록" });
export const selectedLabel = (f: Format) => f.text({ en: "Selected only", ko: "선택한 작업만" });

export interface Stage {
  id: string;
  label: string;
  tone?: "neutral" | "info" | "success" | "warning" | "primary";
}

export interface Task {
  id: string;
  stage: string;
  title: string;
  team?: string;
  /** A calendar date (local midnight), not a moment. */
  due?: Date;
  readOnly?: boolean;
}

export interface BoardContent {
  title: string;
  stages: readonly Stage[];
  tasks: readonly Task[];
}

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): BoardContent => {
  const workshop = f.text({ en: "Workshop", ko: "체험팀" });
  const exhibition = f.text({ en: "Exhibition", ko: "전시팀" });
  const reception = f.text({ en: "Reception", ko: "안내팀" });
  return {
    title: f.text({ en: "Open studio preparations", ko: "공방 개방 행사 준비" }),
    stages: [
      { id: "todo", label: f.text({ en: "To do", ko: "대기" }) },
      { id: "doing", label: f.text({ en: "In progress", ko: "진행 중" }), tone: "info" },
      { id: "done", label: f.text({ en: "Done", ko: "완료" }), tone: "success" },
    ],
    tasks: [
      { id: "ST-31", stage: "todo", team: workshop, due: new Date(2026, 11, 16),
        title: f.text({ en: "Prepare clay for the morning session", ko: "오전 체험용 점토 소분하기" }) },
      { id: "ST-32", stage: "todo", team: exhibition, due: new Date(2026, 11, 17),
        title: f.text({ en: "Arrange the porcelain collection", ko: "백자 전시대 배치하기" }) },
      { id: "ST-27", stage: "doing", team: reception, due: new Date(2026, 11, 15),
        title: f.text({ en: "Print the visitor maps", ko: "관람객 안내 지도 인쇄하기" }) },
      { id: "ST-29", stage: "doing", team: workshop, due: new Date(2026, 11, 16),
        title: f.text({ en: "Fire the glaze samples", ko: "유약 견본 굽기" }) },
      { id: "ST-24", stage: "done", team: exhibition, due: new Date(2026, 11, 12),
        title: f.text({ en: "Photograph the finished pieces", ko: "완성된 작품 촬영하기" }) },
      { id: "ST-25", stage: "done", team: reception, due: new Date(2026, 11, 13),
        title: f.text({ en: "Confirm the workshop capacity", ko: "체험 인원 확정하기" }) },
    ],
  };
};
