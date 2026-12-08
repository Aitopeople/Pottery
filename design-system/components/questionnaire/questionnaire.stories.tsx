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

/** Focuses the first option on mount, as keyboard focus would. */
function FocusFirstOption(props: QuestionnaireProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLButtonElement>("[role=group] button")?.focus(), []);
  return (
    <div ref={ref}>
      <Questionnaire {...props} />
    </div>
  );
}

export const Answered = { args: { defaultAnswer: sample({ en: "Notify customers of the delay", ko: "고객에게 지연 안내" }) } };
export const FocusVisible = { render: (args: QuestionnaireProps) => <FocusFirstOption {...args} /> };
