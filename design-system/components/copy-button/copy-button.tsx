import * as React from "react";
import { cn } from "@/lib/utils";
import { useLabels } from "@/components/ui/pottery-provider";

const text = {
  en: { copy: "Copy", copied: "Copied", copyFailed: "Couldn't copy" },
  ko: { copy: "복사", copied: "복사됨", copyFailed: "복사하지 못했어요" },
};
type Feedback = "idle" | "pending" | "copied" | "failed";
export interface CopyButtonProps extends Omit<React.ComponentProps<"button">,"children" | "type" | "value"> {
  value: string;
  labels?: Partial<typeof text.en>;
  feedbackMs?: number;
  write?: (text: string) => Promise<void>;
  children?: (state: Feedback, label: string) => React.ReactNode;
  unstyled?: boolean;
}

export function CopyButton({ value, labels, children, onClick, write, disabled, feedbackMs = 1500, unstyled, className, ...props }: CopyButtonProps) {
  const l = useLabels(text, labels);
  const [feedback, setFeedback] = React.useState<{ value: string; state: Feedback }>();
  if (feedback && feedback.value !== value) setFeedback(undefined);
  const state = feedback?.value === value ? feedback.state : "idle";
  const current = React.useRef<symbol | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useLayoutEffect(() => () => {
    clearTimeout(timer.current);
    current.current = null;
  }, [value]);
  const label = state === "copied" ? l.copied : state === "failed" ? l.copyFailed : l.copy;
  return <>
    <button {...props} type="button" disabled={disabled} aria-busy={state === "pending" || undefined}
      data-slot="copy-button" data-state={state}
      className={cn(!unstyled && "min-h-(--spacing-lg) min-w-(--spacing-lg) rounded-sm px-xs py-3xs hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[state=failed]:text-danger-fg", className)}
      onClick={async event => {
        if (current.current) return;
        onClick?.(event);
        if (event.defaultPrevented) return;
        const token = current.current = Symbol();
        clearTimeout(timer.current);
        setFeedback({ value, state: "pending" });
        let result: Feedback = "copied";
        try { await (write ? write(value) : navigator.clipboard.writeText(value)); }
        catch { result = "failed"; }
        if (current.current !== token) return;
        current.current = null;
        setFeedback({ value, state: result });
        timer.current = setTimeout(() => setFeedback(undefined), feedbackMs);
      }}>{children ? children(state, label) : label}</button>
    <span role="status" className="sr-only">{state === "copied" || state === "failed" ? label : ""}</span>
  </>;
}
