import * as React from "react";
import { Stepper } from "@/components/ui/stepper";
import { sample } from "@/lib/sample";

export default {
  title: "Navigation/Stepper",
  component: Stepper,
  argTypes: {
    current: { control: { type: "number", min: 0, max: 4 } },
  },
  args: {
    steps: sample({ en: ["Choose file", "Map columns", "Preview", "Import"], ko: ["파일 선택", "열 연결", "미리보기", "가져오기"] }),
    current: 2,
  },
};

export const Default = {};
export const First = { args: { current: 0 } };
export const AllComplete = { args: { current: 4 } };

const eventSteps = sample({ en: ["Event details", "Date and time", "Guests", "Review"], ko: ["기본 정보", "날짜와 시간", "참석자", "확인"] });
const eventLabels = sample({ en: { complete: "Completed", error: "Needs attention" }, ko: { complete: "완료", error: "확인 필요" } });
/** The first step is finished but holds a value to look at again. */
const eventStepsWithError = eventSteps.map((label, i) => (i === 0 ? { label, error: eventLabels.error } : label));

function SelectableSteps({ steps }: { steps: React.ComponentProps<typeof Stepper>["steps"] }) {
  const [current, setCurrent] = React.useState(3);
  return <Stepper steps={steps} current={current} onStepSelect={setCurrent} labels={eventLabels} />;
}

/** A finished step that needs another look: an exclamation mark for the check, and the words beside the name. */
export const StepError = { args: { steps: eventStepsWithError, current: 3, labels: eventLabels } };
/** With `onStepSelect`, the steps before the current one are buttons that go back to them. */
export const Selectable = { render: () => <SelectableSteps steps={eventSteps} /> };
/** Both together, as a wizard's review step shows them: the step to fix is a button. */
export const SelectableWithError = { render: () => <SelectableSteps steps={eventStepsWithError} /> };

export const VerticalRail = {
  args: { direction: "vertical", classNames: { label: "font-semibold", list: "gap-xs" } },
};

function OpenEvent() {
  const [current, setCurrent] = React.useState(1);
  return <Stepper steps={eventSteps.map((label, i) => ({
    label, completed: i === 2, disabled: i === 3,
    error: i === 0 ? sample({ en: "Title missing", ko: "제목을 입력하세요" }) : undefined,
  }))} navigation="all" current={current} onStepSelect={setCurrent} />;
}

export const OpenSteps = { render: () => <OpenEvent /> };
