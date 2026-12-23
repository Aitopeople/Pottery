import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import { backLabel, cancelLabel, saveLaterLabel, savingLabel } from "./words";

export interface StepBarProps {
  /** What the primary button does, named for it: "Next: Payout account", "Back to review", or the task's last act. */
  label: string;
  /** What it says while the step is saved or the values are sent. */
  pendingLabel: string;
  /** True while the step is saved or the values are sent: the buttons are locked, and the primary one keeps focus. */
  pending: boolean;
  /** True on the first step: the secondary button leaves the task (Cancel) instead of going back. */
  first: boolean;
  onBack: () => void;
  /** With `saveStep`: keeps what was typed and leaves, to finish later. */
  onSaveLater?: () => void;
  /** True while the step is saved for later. */
  savingLater?: boolean;
}

/**
 * The end of every step: the primary button that names where it goes, then Back (Cancel on the first step), then,
 * when progress is saved, "Save and finish later". The primary button is never disabled because the step is
 * incomplete: pressing it shows what is missing. While a step is saved it stays focusable, so focus is not lost.
 */
export function StepBar({ label, pendingLabel, pending, first, onBack, onSaveLater, savingLater = false }: StepBarProps) {
  const f = useFormat();
  const busy = pending || savingLater;
  return (
    <div className="flex flex-wrap items-center gap-xs">
      <Button type="submit" disabled={busy} focusableWhenDisabled>
        {pending ? pendingLabel : label}
      </Button>
      <Button type="button" variant="secondary" onClick={onBack} disabled={busy} focusableWhenDisabled>
        {first ? cancelLabel(f) : backLabel(f)}
      </Button>
      {onSaveLater && (
        <Button type="button" variant="ghost" onClick={onSaveLater} disabled={busy} focusableWhenDisabled>
          {savingLater ? savingLabel(f) : saveLaterLabel(f)}
        </Button>
      )}
    </div>
  );
}
