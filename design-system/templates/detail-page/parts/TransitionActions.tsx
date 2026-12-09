import { useId, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { DetailTransition } from "./types";

export interface TransitionActionsProps {
  /** The moves open from the record's current state, in the order of content.ts. */
  transitions: DetailTransition[];
  /** Runs one move. Resolves once it is done; rejects when it failed, and the record stays as it was. */
  run: (transition: DetailTransition) => Promise<void>;
  /** Called when a move without a confirm step failed, so the page can say so. */
  onFailed: (transition: DetailTransition) => void;
  /** The confirm dialog's way back: "Go back". */
  cancel: string;
}

/**
 * The header's actions: what can happen next. Only the moves open from the current state are shown. The
 * first that takes nothing away is the one primary button; a `danger` move is never primary and always asks
 * first. While one move runs, its button says so and keeps focus, and the others wait.
 */
export function TransitionActions({ transitions, run, onFailed, cancel }: TransitionActionsProps) {
  const [open, setOpen] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const errorId = useId();
  const primary = transitions.find((t) => t.tone !== "danger")?.id;

  const start = async (t: DetailTransition) => {
    setRunning(t.id);
    setFailed(null);
    try {
      await run(t);
      setOpen(null);
    } catch {
      if (t.confirm) setFailed(t.id);
      else onFailed(t);
    } finally {
      setRunning(null);
    }
  };

  return (
    <>
      {transitions.map((t) => {
        const variant = t.id === primary ? "primary" : "secondary";
        const busy = running === t.id;
        if (!t.confirm) {
          return (
            <Button key={t.id} variant={variant} disabled={running != null} focusableWhenDisabled onClick={() => start(t)}>
              {busy ? t.pending : t.label}
            </Button>
          );
        }
        return (
          <AlertDialog
            key={t.id}
            open={open === t.id}
            onOpenChange={(next) => {
              // A move in flight finishes before the dialog can close.
              if (running) return;
              setOpen(next ? t.id : null);
              setFailed(null);
            }}
          >
            <AlertDialogTrigger render={<Button variant={variant} disabled={running != null} focusableWhenDisabled />}>{t.label}</AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogTitle>{t.confirm.title}</AlertDialogTitle>
              <AlertDialogDescription>{t.confirm.description}</AlertDialogDescription>
              {/* An alert, so the failure is read out while focus stays on the button that tries again. */}
              {failed === t.id && (
                <Alert tone="danger" aria-labelledby={errorId}>
                  <AlertDescription id={errorId}>{t.failed}</AlertDescription>
                </Alert>
              )}
              <AlertDialogFooter>
                <AlertDialogClose render={<Button variant="secondary" disabled={busy} focusableWhenDisabled />}>{cancel}</AlertDialogClose>
                <Button variant={t.tone === "danger" ? "danger" : "primary"} disabled={busy} focusableWhenDisabled onClick={() => start(t)}>
                  {busy ? t.pending : t.confirm.action}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        );
      })}
    </>
  );
}
