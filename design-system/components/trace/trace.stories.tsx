import * as React from "react";
import { Trace } from "@/components/ui/trace";

type TraceProps = React.ComponentProps<typeof Trace>;

export default {
  title: "AI/Trace",
  component: Trace,
  args: {
    className: "max-w-[28rem]",
    steps: [
      { title: "주문 목록 조회", status: "done", duration: "0.4s", detail: "GET /orders?status=delayed → 4건" },
      { title: "물류센터 출고 기록 확인", status: "done", duration: "1.2s" },
      { title: "고객 안내 문구 작성", status: "running" },
      { title: "안내 발송", status: "pending" },
    ],
  },
};

export const Default = {};

export const Failed = {
  args: {
    steps: [
      { title: "주문 목록 조회", status: "done", duration: "0.4s" },
      { title: "안내 문자 발송 실패", status: "error", duration: "2.1s", detail: "SMS 게이트웨이 응답 없음 (timeout 2s)" },
      { title: "담당자에게 알림", status: "pending" },
    ],
  },
};

/** Runs `act` on the first step that has details, once mounted. Trace keeps which step is open internally. */
function OnFirstDetail({ act, ...props }: TraceProps & { act: (button: HTMLButtonElement) => void }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const done = React.useRef(false); // once, even when StrictMode runs effects twice
  React.useEffect(() => {
    if (done.current) return;
    done.current = true;
    const button = ref.current?.querySelector<HTMLButtonElement>("button[aria-expanded]");
    if (button) act(button);
  }, []);
  return (
    <div ref={ref}>
      <Trace {...props} />
    </div>
  );
}

export const Expanded = { render: (args: TraceProps) => <OnFirstDetail {...args} act={(b) => b.click()} /> };
export const FocusVisible = { render: (args: TraceProps) => <OnFirstDetail {...args} act={(b) => b.focus()} /> };
