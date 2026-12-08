import { Trace } from "@/components/ui/trace";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Trace",
  component: Trace,
  args: {
    className: "max-w-[28rem]",
    steps: [
      {
        title: sample({ en: "Look up orders", ko: "주문 목록 조회" }),
        status: "done",
        duration: "0.4s",
        detail: sample({ en: "GET /orders?status=delayed → 4 orders", ko: "GET /orders?status=delayed → 4건" }),
      },
      { title: sample({ en: "Check warehouse dispatch records", ko: "물류센터 출고 기록 확인" }), status: "done", duration: "1.2s" },
      { title: sample({ en: "Draft customer notice", ko: "고객 안내 문구 작성" }), status: "running" },
      { title: sample({ en: "Send notice", ko: "안내 발송" }), status: "pending" },
    ],
  },
};

export const Default = {};
