import * as React from "react";
import { Stepper } from "@/components/ui/stepper";
import { sample } from "@/lib/sample";

export default {
  title: "Navigation/Stepper",
  component: Stepper,
  args: {
    steps: sample({ en: ["Order received", "Payment confirmed", "Dispatched", "Delivered"], ko: ["주문 접수", "결제 확인", "출고", "배송 완료"] }),
    current: 2,
  },
};

export const Default = {};
export const First = { args: { current: 0 } };
export const AllComplete = { args: { current: 4 } };

const payoutSteps = sample({ en: ["Business details", "Payout account", "Schedule", "Review"], ko: ["사업자 정보", "정산 계좌", "정산 주기", "확인"] });
const payoutLabels = sample({ en: { complete: "Completed", error: "Needs attention" }, ko: { complete: "완료", error: "확인 필요" } });
/** The first step is finished but holds a value to look at again. */
const payoutStepsWithError = payoutSteps.map((label, i) => (i === 0 ? { label, state: "error" as const } : label));

function SelectableSteps({ steps }: { steps: React.ComponentProps<typeof Stepper>["steps"] }) {
  const [current, setCurrent] = React.useState(3);
  return <Stepper steps={steps} current={current} onStepSelect={setCurrent} labels={payoutLabels} />;
}

/** A finished step that needs another look: an exclamation mark for the check, and the words beside the name. */
export const StepError = { args: { steps: payoutStepsWithError, current: 3, labels: payoutLabels } };
/** With `onStepSelect`, the steps before the current one are buttons that go back to them. */
export const Selectable = { render: () => <SelectableSteps steps={payoutSteps} /> };
/** Both together, as a wizard's review step shows them: the step to fix is a button. */
export const SelectableWithError = { render: () => <SelectableSteps steps={payoutStepsWithError} /> };
