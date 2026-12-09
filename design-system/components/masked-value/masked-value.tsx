import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const defaultLabels = {
  reveal: "Show",
  hide: "Hide",
  checking: "Checking…",
  hidden: "Hidden",
  refused: "You don't have permission to see this.",
  failed: "Couldn't check your permission. Try again.",
};

export type MaskedValueState = "hidden" | "checking" | "revealed" | "refused" | "failed";

export interface MaskedValueProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** The full value, shown once a reveal is allowed. */
  value: React.ReactNode;
  /** What shows while hidden: "010-****-5678", "kim***@example.com". Screen readers hear `maskedLabel` instead. */
  masked: React.ReactNode;
  /**
   * Called on every reveal. The product checks permission (and may log the view) and resolves `true` to show
   * the value or `false` to refuse. A rejection is shown as a failed check the person can try again.
   */
  onReveal: () => boolean | Promise<boolean>;
  /** What screen readers hear while hidden. Defaults to `labels.hidden`; say what part shows, e.g. "Hidden, ends in 5678". */
  maskedLabel?: string;
  /** What the value is ("Phone number"): names the group, so the Show button says what it shows. */
  name?: string;
  /** Called when the person hides the value again. */
  onHide?: () => void;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
}

/**
 * A personal value (a phone number, an email) hidden until a person asks to see it and the product allows it.
 * A refused reveal says so; the value stays hidden.
 */
export function MaskedValue({ value, masked, onReveal, maskedLabel, name, onHide, labels, className, ...props }: MaskedValueProps) {
  const l = { ...defaultLabels, ...labels };
  const [state, setState] = React.useState<MaskedValueState>("hidden");
  const request = React.useRef(0);
  React.useEffect(() => () => void request.current++, []);

  const reveal = async () => {
    const id = ++request.current;
    setState("checking");
    let allowed: boolean;
    try {
      allowed = await onReveal();
    } catch {
      if (id === request.current) setState("failed");
      return;
    }
    if (id === request.current) setState(allowed ? "revealed" : "refused");
  };
  const hide = () => {
    request.current++;
    setState("hidden");
    onHide?.();
  };

  const revealed = state === "revealed";
  const message = state === "refused" ? l.refused : state === "failed" ? l.failed : null;
  return (
    <span data-slot="masked-value" data-state={state} role="group" aria-label={name} className={cn("inline-flex flex-col", className)} {...props}>
      <span className="inline-flex flex-wrap items-center gap-xs">
        {/* Polite, so the value is read out when it appears, and "Hidden" when it goes. */}
        <span data-slot="masked-value-text" aria-live="polite" className="text-body-sm wrap-anywhere text-fg tabular-nums">
          {revealed ? (
            value
          ) : (
            <>
              <span aria-hidden>{masked}</span>
              <span className="sr-only">{maskedLabel ?? l.hidden}</span>
            </>
          )}
        </span>
        <Button
          variant="ghost"
          size="sm"
          disabled={state === "checking"}
          focusableWhenDisabled
          onClick={revealed ? hide : reveal}
          className="-my-2xs"
        >
          {state === "checking" ? l.checking : revealed ? l.hide : l.reveal}
        </Button>
      </span>
      {/* Always in the document, so the message is announced when it fills in. */}
      <span data-slot="masked-value-message" role="status" className={cn("text-label-sm text-danger-fg", message != null && "mt-3xs")}>
        {message}
      </span>
    </span>
  );
}
