import { Trace } from "@/components/ui/trace";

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
