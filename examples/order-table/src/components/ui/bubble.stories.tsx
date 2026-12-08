import { Bubble } from "@/components/ui/bubble";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Bubble",
  component: Bubble,
  args: { children: sample({ en: "Show me only the delayed orders", ko: "지연된 주문만 모아줘" }) },
  argTypes: { from: { options: ["user", "assistant"] } },
};

export const User = { args: { from: "user" } };
export const Assistant = {
  args: {
    from: "assistant",
    children: sample({ en: "Found 4 delayed orders. All are waiting to ship from the same fulfillment center.", ko: "지연 주문 4건을 찾았다. 모두 같은 물류센터에서 출고 대기 중이다." }),
  },
};
