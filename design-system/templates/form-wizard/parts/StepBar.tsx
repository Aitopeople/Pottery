import type * as React from "react";
import { Button } from "@/components/ui/button";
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

/*
 * A button's label names the next step, so it can be longer than a button's line on a narrow screen with large
 * text: the buttons here grow in height and wrap their words instead of running off the screen. `cn` joins classes
 * rather than merging them, so a class on Button cannot undo its own height and no-wrap; the bar sets them on the
 * buttons it holds. Button itself should allow it (a note for the merge).
 */
const bar = "flex flex-wrap items-center gap-xs [&>button]:h-auto [&>button]:min-h-(--spacing-control-md) [&>button]:max-w-full [&>button]:whitespace-normal";
const Label = ({ children }: { children: React.ReactNode }) => <span className="py-2xs whitespace-normal break-keep wrap-break-word">{children}</span>;

/**
 * The end of every step: the primary button that names where it goes, then Back (Cancel on the first step), then,
 * when progress is saved, "Save and finish later". The primary button is never disabled because the step is
 * incomplete: pressing it shows what is missing. While a step is saved it stays focusable, so focus is not lost.
 */
export function StepBar({ label, pendingLabel, pending, first, onBack, onSaveLater, savingLater = false }: StepBarProps) {
  const busy = pending || savingLater;
  return (
    <div className={bar}>
      <Button type="submit" disabled={busy} focusableWhenDisabled>
        <Label>{pending ? pendingLabel : label}</Label>
      </Button>
      <Button type="button" variant="secondary" onClick={onBack} disabled={busy} focusableWhenDisabled>
        <Label>{first ? cancelLabel() : backLabel()}</Label>
      </Button>
      {onSaveLater && (
        <Button type="button" variant="ghost" onClick={onSaveLater} disabled={busy} focusableWhenDisabled>
          <Label>{savingLater ? savingLabel() : saveLaterLabel()}</Label>
        </Button>
      )}
    </div>
  );
}
