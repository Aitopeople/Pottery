import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";

export interface DiscardChangesProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Leave the form and lose what was typed. */
  onDiscard: () => void;
}

/**
 * Asked when people cancel with changes not yet sent. Keeping them is the safe choice and comes first;
 * leaving throws away only what was typed here, never the saved record.
 */
export function DiscardChanges({ open, onOpenChange, onDiscard }: DiscardChangesProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>{sample({ en: "Discard your changes?", ko: "입력한 내용을 버릴까요?" })}</AlertDialogTitle>
        <AlertDialogDescription>
          {sample({
            en: "What you entered on this page hasn't been saved. If you leave now, it will be lost.",
            ko: "이 페이지에 입력한 내용은 아직 저장되지 않았어요. 지금 나가면 사라져요.",
          })}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>{sample({ en: "Keep editing", ko: "계속 입력" })}</AlertDialogClose>
          <AlertDialogClose render={<Button variant="danger" />} onClick={onDiscard}>
            {sample({ en: "Discard", ko: "버리기" })}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
