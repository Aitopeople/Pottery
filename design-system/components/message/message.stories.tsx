import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { sample } from "@/lib/sample";

export default { title: "Communication/Message", component: Message };

export const Conversation = {
  render: () => (
    <div className="flex max-w-[32rem] flex-col gap-md">
      <Message from="user" name={sample({ en: "You", ko: "나" })} time="10:51">
        {sample({ en: "What's on my calendar this afternoon?", ko: "오늘 오후 일정을 알려 주세요." })}
      </Message>
      <Message from="assistant" name="Pottery" time="10:51">
        {sample({
          en: "You have a design review at 2 PM and a team meeting at 4 PM.",
          ko: "오후 2시에는 디자인 리뷰가 있고, 4시에는 팀 회의가 있어요.",
        })}
      </Message>
    </div>
  ),
};

export const User = {
  render: () => (
    <div className="max-w-[32rem]">
      <Message from="user" name={sample({ en: "You", ko: "나" })} time="10:52">
        {sample({ en: "Draft a reminder for the team meeting.", ko: "팀 회의 알림 문구를 써 주세요." })}
      </Message>
    </div>
  ),
};

export const Assistant = {
  render: () => (
    <div className="max-w-[32rem]">
      <Message from="assistant" name="Pottery" time="10:52">
        {sample({ en: "Our team meeting starts at 4 PM today. See you in Room 301!", ko: "오늘 오후 4시에 팀 회의가 있어요. 301호에서 만나요!" })}
      </Message>
    </div>
  ),
};

export const WithActions = {
  tags: ["reflow"],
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
        {sample({ en: "Quick reminder that we're meeting in Room 301 at 4 PM.", ko: "잠시 후 오후 4시, 301호에서 팀 회의를 시작해요." })}
      </Message>
    </div>
  ),
};

export const TeamThread = {
  tags: ["narrow", "reflow"],
  render: () => <div className="flex flex-col gap-lg">
    <Message name="Alex" bubble={false}>{sample({ en: "The first draft is ready.", ko: "첫 시안을 준비했어요." })}</Message>
    <Message align="center" bubble={{ tone: "plain" }}>{sample({ en: "Today", ko: "오늘" })}</Message>
    <Message align="start" name="Min" bubble={{ tone: "primary", corner: "none" }}>
      {sample({ en: "Can we try a wider layout?", ko: "좀 더 넓게 배치해 볼까요?" })}
    </Message>
  </div>,
};
