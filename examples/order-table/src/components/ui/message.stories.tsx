import { Message } from "@/components/ui/message";
import { sample } from "@/lib/sample";

export default { title: "AI/Message", component: Message };

export const Conversation = {
  render: () => (
    <div className="flex max-w-[32rem] flex-col gap-md">
      <Message from="user" name={sample({ en: "You", ko: "나" })} time="10:51">
        {sample({ en: "Show me only the delayed orders", ko: "지연된 주문만 모아줘" })}
      </Message>
      <Message from="assistant" name="Pottery" time="10:51">
        {sample({
          en: "I found 4 delayed orders. They're all waiting to ship from the same fulfillment center.",
          ko: "지연 주문 4건을 찾았다. 모두 같은 물류센터에서 출고 대기 중이다.",
        })}
      </Message>
    </div>
  ),
};
