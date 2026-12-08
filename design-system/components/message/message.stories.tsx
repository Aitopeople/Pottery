import { Button } from "@/components/ui/button";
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

export const User = {
  render: () => (
    <div className="max-w-[32rem]">
      <Message from="user" name="나" time="10:52">
        지연 주문 고객에게 안내 문자를 보내줘
      </Message>
    </div>
  ),
};

export const Assistant = {
  render: () => (
    <div className="max-w-[32rem]">
      <Message from="assistant" name="Pottery" time="10:52">
        안내 문자 초안을 만들었다. 보내기 전에 확인해 달라.
      </Message>
    </div>
  ),
};

export const WithActions = {
  render: () => (
    <div className="max-w-[32rem]">
      <Message
        from="assistant"
        name="Pottery"
        time="10:53"
        actions={
          <>
            <Button size="sm" variant="ghost">
              복사
            </Button>
            <Button size="sm" variant="ghost">
              다시 생성
            </Button>
          </>
        }
      >
        지연 주문 4건 모두 내일 오전에 출고된다.
      </Message>
    </div>
  ),
};
