import { sample } from "@/lib/sample";
import type { CalendarContent } from "./parts/types";

export const content: CalendarContent = {
  title: sample({ en: "Recording studio", ko: "녹음실 일정" }),
  timeZone: "Asia/Seoul",
  initialDate: "2026-12-14",
  entries: [
    { id: "archive", kind: "booking", title: sample({ en: "Archive interview", ko: "구술 기록 인터뷰" }),
      start: "2026-12-10T10:30:00+09:00", end: "2026-12-10T11:00:00+09:00" },
    { id: "sound", kind: "booking", title: sample({ en: "Sound check", ko: "음향 점검" }),
      start: "2026-12-14T09:30:00+09:00", end: "2026-12-14T10:00:00+09:00" },
    { id: "session", kind: "booking", title: sample({ en: "Acoustic session", ko: "어쿠스틱 라이브 녹음" }),
      start: "2026-12-14T10:00:00+09:00", end: "2026-12-14T12:00:00+09:00" },
    { id: "mix", kind: "deadline", title: sample({ en: "Send the final mix", ko: "최종 믹스 전달" }),
      start: "2026-12-14T17:00:00+09:00" },
    { id: "night", kind: "booking", title: sample({ en: "Midnight radio", ko: "심야 라디오 생방송" }),
      start: "2026-12-14T14:30:00Z", end: "2026-12-14T16:00:00Z" },
    { id: "scripts", kind: "deadline", title: sample({ en: "Review winter scripts", ko: "겨울 특집 대본 검토" }),
      start: "2026-12-18T13:30:00+09:00" },
  ],
};
