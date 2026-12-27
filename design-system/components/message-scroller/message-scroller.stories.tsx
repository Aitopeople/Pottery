import * as React from "react";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { MessageScroller } from "@/components/ui/message-scroller";
import { sample } from "@/lib/sample";

const messageText = (n: number) => sample({ en: `Message ${n}`, ko: `메시지 ${n}` });

function Demo() {
  const [items, setItems] = React.useState(() => Array.from({ length: 6 }, (_, i) => messageText(i + 1)));
  return (
    <div className="flex max-w-[28rem] flex-col gap-sm">
      <MessageScroller
        aria-label={sample({ en: "Conversation", ko: "대화" })}
        labels={sample({ en: undefined, ko: { jumpToLatest: "새 메시지로 이동" } })}
        className="h-[16rem] rounded-md border border-line">
        {items.map((t, i) => (
          <Message key={t} from={i % 2 ? "assistant" : "user"} name={i % 2 ? "Pottery" : sample({ en: "You", ko: "나" })}>
            {t}
          </Message>
        ))}
      </MessageScroller>
      <Button size="sm" variant="secondary" onClick={() => setItems((p) => [...p, messageText(p.length + 1)])}>
        {sample({ en: "Add message", ko: "메시지 추가" })}
      </Button>
    </div>
  );
}

export default { title: "Communication/Message Scroller", component: MessageScroller };

export const Default = { render: () => <Demo /> };
