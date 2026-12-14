import { useRef, useState } from "react";
import { sample } from "@/lib/sample";
import { content } from "./content";
import { CalendarPage, type ScheduleEntry } from "./page";

export default { title: "Templates/Calendar page", component: CalendarPage, args: { content } };

// Keep interactions deterministic when the installed schedule has different dates, a new zone or no events.
const session = {
  id: "session", kind: "booking", title: sample({ en: "Planning meeting", ko: "기획 회의" }),
  start: "2026-12-14T00:30:00Z", end: "2026-12-14T01:30:00Z",
} satisfies ScheduleEntry;
const deadline = {
  id: "notes", kind: "deadline", title: sample({ en: "Share notes", ko: "회의록 공유" }), start: "2026-12-14T02:00:00Z",
} satisfies ScheduleEntry;
const night = {
  ...session, id: "night", title: sample({ en: "Overnight maintenance", ko: "야간 점검" }),
  start: "2026-12-14T14:30:00Z", end: "2026-12-14T16:00:00Z",
};
const fixture = { ...content, timeZone: "Asia/Seoul", initialDate: "2026-12-14", entries: [session, deadline, night] };
const args = { content: fixture };
const click = (name: string) => ({ click: { role: "button", name } });
const list = click(sample({ en: "List", ko: "목록" }));
const edit = click(sample({ en: "Edit event", ko: "일정 수정" }));
const save = click(sample({ en: "Save", ko: "저장" }));
const add = click(sample({ en: "Add event", ko: "일정 추가" }));
const update = { fill: { label: sample({ en: "Event title", ko: "일정 제목" }), value: sample({ en: "Team review", ko: "팀 검토" }) } };
const editing = () => [click(session.title), edit];

export const Default = { tags: ["reflow"] };
export const Loading = { args: { status: "loading" } };
export const EmptyFirstUse = { args: { content: { ...content, entries: [] } } };
export const EmptyDay = { args: { content: { ...fixture, initialDate: "2026-12-16" } } };
export const ErrorRetry = {
  render: function Retry() {
    const [failed, setFailed] = useState(true);
    return <CalendarPage status={failed ? "error" : "ready"} onRetry={() => setFailed(false)} />;
  },
};
export const LongText = {
  tags: ["reflow"],
  args: { content: { ...fixture, entries: [{ ...session, title: sample({
    en: "Review the accessibility of the exhibition plan with the international partners",
    ko: "국제협력사업본부와전시기획운영지원팀의공동접근성검토회의",
  }) }] } },
};
export const ListView = { args, flow: () => [click(session.title), list] };
export const Overnight = { args: { content: { ...fixture, initialDate: "2026-12-15" } }, flow: () => [click(night.title)] };
export const ReadOnly = { args: { ...args, readOnly: true } };
export const EditBooking = { tags: ["reflow"], args, flow: editing };
export const EditDeadline = { args, flow: () => [click(deadline.title), edit] };
export const NewEvent = {
  args, flow: () => [add],
  keyboardFlow: () => {
    const title = { role: "textbox", name: update.fill.label };
    const due = { role: "button", name: sample({ en: "Deadline", ko: "마감" }) };
    return [
      { press: "Tab" }, { expectFocus: add.click }, { press: "Enter" }, { expectFocus: title },
      { press: "Shift+Tab" }, { expectFocus: due }, { press: "Enter" },
      { press: "Tab" }, { expectFocus: title },
    ];
  },
};
export const Conflict = {
  tags: ["reflow"], args, flow: () => [add, update, save],
  keyboardFlow: () => {
    const start = { role: "group", name: sample({ en: "Start time", ko: "시작 시각" }), within: true };
    const end = { role: "group", name: sample({ en: "End time", ko: "종료 시각" }), within: true };
    const cancel = { role: "button", name: sample({ en: "Cancel", ko: "취소" }) };
    const tab = { press: "Tab" };
    return [
      tab, { expectFocus: add.click }, { press: "Enter" }, { expectFocus: { role: "textbox", name: update.fill.label } },
      { press: "x" }, { press: "Enter" }, { expectFocus: start },
      tab, tab, tab, tab, { expectFocus: end },
      tab, tab, tab, { expectFocus: cancel }, { press: "Enter" }, { expectFocus: add.click },
    ];
  },
};
export const Saving = { args: { ...args, onSave: () => new Promise<void>(() => {}) }, flow: () => [...editing(), update, save] };
export const SaveFailed = { args: { ...args, onSave: () => Promise.reject(new Error("Offline")) }, flow: () => [...editing(), update, save] };
export const Saved = { args, flow: () => [...editing(), update, save, { waitFor: { role: "button", name: update.fill.value } }] };

export const SaveRetried = {
  tags: ["reflow"],
  render: function RetrySave() {
    const first = useRef(true);
    const [entries, setEntries] = useState<ScheduleEntry[]>(fixture.entries);
    return <CalendarPage content={{ ...fixture, entries }} onSave={async next => {
      if (first.current) {
        first.current = false;
        throw new Error("Offline");
      }
      setEntries(rows => rows.some(row => row.id === next.id)
        ? rows.map(row => row.id === next.id ? next : row) : [...rows, next]);
    }} />;
  },
  flow: () => [...editing(), update, save, { waitFor: { role: "alert", name: "" } }, save,
    { waitFor: { role: "button", name: update.fill.value } }],
};
