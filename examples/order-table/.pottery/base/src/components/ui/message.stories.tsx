import { Message } from "@/components/ui/message";

export default { title: "AI/Message", component: Message };

export const Conversation = {
  render: () => (
    <div className="flex max-w-[32rem] flex-col gap-md">
      <Message from="user" name="나" time="10:51">
        지연된 주문만 모아줘
      </Message>
      <Message from="assistant" name="Pottery" time="10:51">
        지연 주문 4건을 찾았다. 모두 같은 물류센터에서 출고 대기 중이다.
      </Message>
    </div>
  ),
};
