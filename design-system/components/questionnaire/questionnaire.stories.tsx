import * as React from "react";
import { Questionnaire, type QuestionnaireProps } from "@/components/ui/questionnaire";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Questionnaire",
  component: Questionnaire,
  args: {
    question: sample({ en: "How should I handle the 4 delayed orders?", ko: "지연 주문 4건을 어떻게 처리할까?" }),
    options: sample({
      en: ["Notify customers of the delay", "Reassign to another center", "Leave as is"],
      ko: ["고객에게 지연 안내", "다른 센터로 재배정", "그대로 두기"],
    }),
    labels: sample({ en: undefined, ko: { other: "직접 답하기", send: "보내기" } }),
    className: "max-w-[30rem]",
  },
};

export const Default = {};

export const OptionsOnly = { args: { allowOther: false } };

/** Runs `act` on the first option once mounted. Questionnaire keeps its answer internally. */
function OnFirstOption({ act, ...props }: QuestionnaireProps & { act: (button: HTMLButtonElement) => void }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const done = React.useRef(false); // once, even when StrictMode runs effects twice
  React.useEffect(() => {
    if (done.current) return;
    done.current = true;
    const button = ref.current?.querySelector<HTMLButtonElement>("[role=group] button");
    if (button) act(button);
  }, []);
  return (
    <div ref={ref}>
      <Questionnaire {...props} />
    </div>
  );
}

export const Answered = { render: (args: QuestionnaireProps) => <OnFirstOption {...args} act={(b) => b.click()} /> };
export const FocusVisible = { render: (args: QuestionnaireProps) => <OnFirstOption {...args} act={(b) => b.focus()} /> };
