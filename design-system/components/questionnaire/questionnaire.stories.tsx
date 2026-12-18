import * as React from "react";
import { Questionnaire, type QuestionnaireProps } from "@/components/ui/questionnaire";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Questionnaire",
  component: Questionnaire,
  args: {
    question: sample({ en: "How should I summarize the meeting?", ko: "회의 내용을 어떻게 정리할까요?" }),
    options: sample({
      en: ["Key points", "Action items", "Full minutes"],
      ko: ["핵심 요약", "할 일 목록", "상세 회의록"],
    }),
    labels: sample({ en: undefined, ko: { other: "직접 답하기", send: "보내기" } }),
    className: "max-w-[30rem]",
  },
};

export const Default = {
  keyboardFlow: () => {
    const option = { role: "button", name: sample({ en: "Key points", ko: "핵심 요약" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...option, pressed: false } },
      { press: "Space" }, { expectFocus: { ...option, pressed: true } },
    ];
  },
};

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

export const Answered = { args: { defaultAnswer: sample({ en: "Key points", ko: "핵심 요약" }) } };
export const FocusVisible = { render: (args: QuestionnaireProps) => <FocusFirstOption {...args} /> };
