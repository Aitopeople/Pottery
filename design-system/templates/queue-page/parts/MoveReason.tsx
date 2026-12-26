import { type FormEvent, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { useFormat } from "@/components/ui/pottery-provider";
import { Textarea } from "@/components/ui/textarea";

export interface MoveReasonProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The question: "Reject 2 requests?". */
  title: string;
  /** The reason field's label: who reads it, such as "Reason the customer sees". */
  label: string;
  placeholder?: string;
  /** The confirm button: the move's own label, "Reject 2 requests". */
  confirm: string;
  /** `danger` for a move that ends the request. */
  tone?: "danger";
  /** Confirm pressed with a reason written. */
  onConfirm: (reason: string) => void;
}

/**
 * Asks why before a move that needs a reason (rejecting, cancelling). The reason is required: an empty one is
 * refused with a message at the field, not with a disabled button that says nothing.
 */
export function MoveReason({ open, onOpenChange, title, label, placeholder, confirm, tone, onConfirm }: MoveReasonProps) {
  const f = useFormat();
  const fieldId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const errorId = useId();
  const [reason, setReason] = useState("");
  const [missing, setMissing] = useState(false);
  const change = (next: boolean) => {
    if (!next) {
      setReason("");
      setMissing(false);
    }
    onOpenChange(next);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!reason.trim()) {
      setMissing(true);
      input.current?.focus();
      return;
    }
    onConfirm(reason.trim());
    change(false);
  };
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent>
        <form onSubmit={submit} noValidate>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{f.text({ en: "It is saved with each selected row.", ko: "고른 행마다 함께 저장돼요." })}</DialogDescription>
          <div className="mt-md flex flex-col gap-2xs">
            <label htmlFor={fieldId} className="text-body-sm font-medium text-fg">
              {label}
            </label>
            <Textarea
              autoGrow
              ref={input}
              required
              id={fieldId}
              rows={3}
              value={reason}
              placeholder={placeholder}
              aria-invalid={missing || undefined}
              aria-describedby={missing ? errorId : undefined}
              onChange={(e) => {
                setReason(e.target.value);
                if (e.target.value.trim()) setMissing(false);
              }}
            />
            {missing && (
              <p id={errorId} role="alert" className="text-label-sm text-danger-fg">
                {f.text({ en: "Write the reason first.", ko: "사유를 먼저 적어 주세요." })}
              </p>
            )}
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="secondary" />}>{f.text({ en: "Cancel", ko: "취소" })}</DialogClose>
            <Button type="submit" variant={tone === "danger" ? "danger" : "primary"}>
              {confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
