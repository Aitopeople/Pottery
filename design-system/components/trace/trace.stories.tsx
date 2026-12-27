import * as React from "react";
import { Trace } from "@/components/ui/trace";
import { sample } from "@/lib/sample";

type TraceProps = React.ComponentProps<typeof Trace>;

export default {
  title: "Feedback/Trace",
  component: Trace,
  argTypes: {
    defaultOpen: { control: { type: "number", min: 0, max: 3 } },
  },
  args: {
    className: "max-w-[28rem]",
    labels: sample({ en: undefined, ko: { done: "완료", running: "진행 중", error: "실패", pending: "대기" } }),
    steps: [
      {
        title: sample({ en: "Find documents", ko: "문서 검색" }),
        status: "done",
        duration: "0.4s",
        detail: sample({ en: "Found 4 documents", ko: "문서 4개를 찾았어요." }),
      },
      { title: sample({ en: "Read documents", ko: "문서 읽기" }), status: "done", duration: "1.2s" },
      { title: sample({ en: "Summarize key points", ko: "핵심 내용 요약" }), status: "running" },
      { title: sample({ en: "Save summary", ko: "요약 저장" }), status: "pending" },
    ],
  },
};

export const Default = {};

export const LongStep = {
  tags: ["reflow", "narrow"],
  args: {
    defaultOpen: 0,
    steps: [{
      title: sample({ en: "Validating the exported document", ko: "내보내기 문서의 무결성을 확인하는 중" }),
      detail: "report-2026-12-123456789012345678901234567890",
      duration: sample({ en: "1 hour 24 minutes 30 seconds", ko: "1시간 24분 30초" }),
      status: "done",
    }],
  },
};

export const Failed = {
  args: {
    steps: [
      { title: sample({ en: "Find documents", ko: "문서 검색" }), status: "done", duration: "0.4s" },
      { title: sample({ en: "Could not read document", ko: "문서 읽기 실패" }), status: "error", duration: "2.1s", detail: sample({ en: "The server did not respond within 2 seconds.", ko: "서버가 2초 안에 응답하지 않았어요." }) },
      { title: sample({ en: "Summarize key points", ko: "핵심 내용 요약" }), status: "pending" },
    ],
  },
};

/** Focuses the first step that has details on mount, as keyboard focus would. */
function FocusFirstDetail(props: TraceProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus(), []);
  return (
    <div ref={ref}>
      <Trace {...props} />
    </div>
  );
}

export const Expanded = { args: { defaultOpen: 0 } };
export const FocusVisible = { render: (args: TraceProps) => <FocusFirstDetail {...args} /> };
