import * as React from "react";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { MessageScroller } from "@/components/ui/message-scroller";

function Demo() {
  const [items, setItems] = React.useState(() => Array.from({ length: 6 }, (_, i) => "메시지 " + (i + 1)));
  return (
    <div className="flex max-w-[28rem] flex-col gap-sm">
      <MessageScroller aria-label="대화" className="h-[16rem] rounded-md border border-line">
        {items.map((t, i) => (
          <Message key={t} from={i % 2 ? "assistant" : "user"} name={i % 2 ? "Pottery" : "나"}>
            {t}
          </Message>
        ))}
      </MessageScroller>
      <Button size="sm" variant="secondary" onClick={() => setItems((p) => [...p, "메시지 " + (p.length + 1)])}>
        메시지 추가
      </Button>
    </div>
  );
}

export default { title: "AI/Message Scroller", component: MessageScroller };

export const Default = { render: () => <Demo /> };
