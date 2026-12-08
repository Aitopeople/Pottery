import { Button } from "@/components/ui/button";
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

export const User = {
  render: () => (
    <div className="max-w-[32rem]">
      <Message from="user" name={sample({ en: "You", ko: "나" })} time="10:52">
        {sample({ en: "Text the customers whose orders are delayed", ko: "지연 주문 고객에게 안내 문자를 보내줘" })}
      </Message>
    </div>
  ),
};

export const Assistant = {
  render: () => (
    <div className="max-w-[32rem]">
      <Message from="assistant" name="Pottery" time="10:52">
        {sample({ en: "I drafted the text message. Please review it before it goes out.", ko: "안내 문자 초안을 만들었다. 보내기 전에 확인해 달라." })}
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
              {sample({ en: "Copy", ko: "복사" })}
            </Button>
            <Button size="sm" variant="ghost">
              {sample({ en: "Regenerate", ko: "다시 생성" })}
            </Button>
          </>
        }
      >
        {sample({ en: "All 4 delayed orders ship tomorrow morning.", ko: "지연 주문 4건 모두 내일 오전에 출고된다." })}
      </Message>
    </div>
  ),
};
