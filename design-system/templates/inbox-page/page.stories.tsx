import { useState } from "react";
import { sample } from "@/lib/sample";
import { content } from "./content";
import { InboxPage, type InboxMessage } from "./page";

export default { title: "Templates/Inbox page", component: InboxPage, args: { content } };

// Keep actions reachable even when the installed inbox is empty or has no linked resources.
const first = {
  id: "planning",
  sender: sample({ en: "Operations", ko: "운영팀" }),
  receivedAt: "2026-06-18T16:10:00+09:00",
  read: false,
  subject: sample({ en: "The weekly meeting has moved", ko: "주간 회의 장소가 바뀌었어요" }),
  body: sample({ en: "Please join us in the library this week. The usual meeting room is being repainted.", ko: "회의실 도장 공사로 이번 주에는 자료실에서 만나요." }),
  resource: {
    label: sample({ en: "View agenda", ko: "회의 안건 보기" }),
    description: sample({ en: "Review the summer schedule and confirm weekend cover.", ko: "여름 일정을 검토하고 주말 근무자를 정해요." }),
  },
} satisfies InboxMessage;
const longMessage = {
  ...first,
  sender: sample({ en: "International Partnerships and Community Programmes Team", ko: "지역사회문화프로그램기획및국제협력운영지원팀" }),
  subject: sample({ en: "New meeting location for the summer programme and weekend staffing review", ko: "여름 프로그램 운영 일정과 주말 근무표를 검토하는 주간 회의 장소가 바뀌었어요" }),
};
const args = { content: { ...content, messages: [first] } };
const button = (name: string) => ({ role: "button", name });
const open = { click: button(first.subject) };
const mark = { click: button(sample({ en: "Mark as read", ko: "읽음으로 표시" })) };
const unread = { click: button(sample({ en: "Unread only", ko: "안 읽은 메시지만" })) };
const back = { click: button(sample({ en: "Back to messages", ko: "목록으로 돌아가기" })) };

export const Default = {};
export const Loading = { args: { status: "loading" } };
export const EmptyFirstUse = { args: { content: { ...content, messages: [] } } };
export const ErrorRetry = {
  render: function Retry() {
    const [failed, setFailed] = useState(true);
    return <InboxPage status={failed ? "error" : "ready"} onRetry={() => setFailed(false)} />;
  },
};
export const LongText = { args: { content: { ...content, messages: [longMessage] } } };
export const UnreadOnly = { args, flow: () => [unread] };
export const NoResults = {
  args,
  flow: () => [{ fill: { label: sample({ en: "Search messages", ko: "메시지 검색" }), value: "ZX-8301" } }],
};
export const OpenMessage = { args, flow: () => [open] };
export const OpenResource = { args, flow: () => [open, { click: button(first.resource.label) }] };
export const MarkRead = { args, flow: () => [open, mark, { waitFor: button(sample({ en: "Mark as unread", ko: "안 읽음으로 표시" })) }] };
export const CaughtUp = { args, flow: () => [unread, open, mark, back] };
export const Saving = { args: { ...args, onReadChange: () => new Promise<void>(() => {}) }, flow: () => [open, mark] };
export const SaveFailed = { args: { ...args, onReadChange: () => Promise.reject(new Error("Offline")) }, flow: () => [open, mark] };
export const SaveFailedInList = {
  args: SaveFailed.args,
  flow: () => [open, mark, back, { waitFor: button(sample({ en: "Reopen message", ko: "메시지 다시 열기" })) }],
};
