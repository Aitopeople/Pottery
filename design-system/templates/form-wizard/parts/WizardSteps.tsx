import { Stepper, type StepperStep } from "@/components/ui/stepper";
import { useFormat } from "@/components/ui/pottery-provider";
import { stepperLabels } from "./words";

export interface WizardStepsProps {
  /** Every step's title, the review's last. */
  titles: string[];
  /** The step people are on. */
  current: number;
  /** Steps that hold a value to look at again (a refusal from the service). Shown only on steps before `current`. */
  needsAttention?: number[];
  /** Go back to a finished step. Without it the steps only show progress. */
  onSelect?: (index: number) => void;
}

/**
 * Where people are in the task: every step, the one they are on, the ones they finished (each a button back to
 * it) and the ones that need another look, said in words beside an exclamation mark. Moving focus after a step is
 * chosen is the page's: it puts focus on the step's heading.
 */
export function WizardSteps({ titles, current, needsAttention = [], onSelect }: WizardStepsProps) {
  const f = useFormat();
  const steps: StepperStep[] = titles.map((label, i) => (needsAttention.includes(i) ? { label, state: "error" } : label));
  return <Stepper steps={steps} current={current} onStepSelect={onSelect} labels={stepperLabels(f)} />;
}
