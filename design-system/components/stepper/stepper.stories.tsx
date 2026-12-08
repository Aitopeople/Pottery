import { Stepper } from "@/components/ui/stepper";
import { sample } from "@/lib/sample";

export default {
  title: "Navigation/Stepper",
  component: Stepper,
  args: {
    steps: sample({ en: ["Order received", "Payment confirmed", "Dispatched", "Delivered"], ko: ["주문 접수", "결제 확인", "출고", "배송 완료"] }),
    current: 2,
  },
};

export const Default = {};
export const First = { args: { current: 0 } };
export const AllComplete = { args: { current: 4 } };
