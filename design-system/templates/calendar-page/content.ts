import type { Format } from "@/lib/format";
import type { CalendarContent } from "./parts/types";

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): CalendarContent => ({
  title: f.text({ en: "Recording studio", ko: "녹음실 일정" }),
  timeZone: "Asia/Seoul",
  initialDate: "2026-12-14",
  entries: [
    { id: "archive", kind: "booking", title: f.text({ en: "Archive interview", ko: "구술 기록 인터뷰" }),
      start: "2026-12-10T10:30:00+09:00", end: "2026-12-10T11:00:00+09:00" },
    { id: "sound", kind: "booking", title: f.text({ en: "Sound check", ko: "음향 점검" }),
      start: "2026-12-14T09:30:00+09:00", end: "2026-12-14T10:00:00+09:00" },
    { id: "session", kind: "booking", title: f.text({ en: "Acoustic session", ko: "어쿠스틱 라이브 녹음" }),
      start: "2026-12-14T10:00:00+09:00", end: "2026-12-14T12:00:00+09:00" },
    { id: "mix", kind: "deadline", title: f.text({ en: "Send the final mix", ko: "최종 믹스 전달" }),
      start: "2026-12-14T17:00:00+09:00" },
    { id: "night", kind: "booking", title: f.text({ en: "Midnight radio", ko: "심야 라디오 생방송" }),
      start: "2026-12-14T14:30:00Z", end: "2026-12-14T16:00:00Z" },
    { id: "scripts", kind: "deadline", title: f.text({ en: "Review winter scripts", ko: "겨울 특집 대본 검토" }),
      start: "2026-12-18T13:30:00+09:00" },
  ],
});
