import { Bubble } from "@/components/ui/bubble";

export default {
  title: "AI/Bubble",
  component: Bubble,
  args: { children: "지연된 주문만 모아줘" },
  argTypes: { from: { options: ["user", "assistant"] } },
};

export const User = { args: { from: "user" } };
export const Assistant = { args: { from: "assistant", children: "지연 주문 4건을 찾았다. 모두 같은 물류센터에서 출고 대기 중이다." } };
