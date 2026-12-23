import { useId, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import { josa } from "@/lib/format";
import { blockedTitle, removeTitle } from "./words";

/** Whom the dialog asks about. */
export interface RemoveTarget {
  name: string;
  /** The member is the viewer: removing is leaving. */
  self: boolean;
  /** The member is the last of the guarded role, named here: the dialog says why not and what to do first, and offers no removal. */
  blockedBy?: string;
}

export interface RemoveMemberProps {
  /** The member asked about; `null` when the dialog is closed. */
  target: RemoveTarget | null;
  onClose: () => void;
  /** The place they leave: "Maple Hill Academy". */
  place: string;
  /** Removes them. Resolves once done; rejects when it failed, and they stay. */
  remove: () => Promise<void>;
}

/**
 * Asked before someone is removed, since it takes their access away at once. For the last member of the
 * guarded role there is nothing to confirm: the dialog says it cannot be done, why (the place would have no one
 * to run it), and what to do first. While the removal runs the dialog stays; a failure is said inside it, and the
 * same button tries again.
 */
export function RemoveMember({ target, onClose, place, remove }: RemoveMemberProps) {
  const f = useFormat();
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  // The last one asked about, so the words stay while the dialog closes.
  const [shown, setShown] = useState<RemoveTarget | null>(target);
  const errorId = useId();
  const [asked, setAsked] = useState(target);
  if (asked !== target) {
    setAsked(target);
    setFailed(false);
    if (target) setShown(target);
  }

  const { name = "", self = false, blockedBy } = shown ?? {};
  const confirm = async () => {
    setRunning(true);
    setFailed(false);
    try {
      await remove();
    } catch {
      setFailed(true);
    } finally {
      setRunning(false);
    }
  };

  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        // A removal in flight finishes before the dialog can close.
        if (!open && !running) onClose();
      }}
    >
      <AlertDialogContent>
        {blockedBy ? (
          <>
            <AlertDialogTitle>{blockedTitle(f, name, self)}</AlertDialogTitle>
            <AlertDialogDescription>
              {self
                ? f.text({
                    en: `You're the only ${blockedBy}, and ${place} needs at least one. Give someone else the ${blockedBy} role first, then you can leave.`,
                    ko: `${place}에는 ${josa(blockedBy, "이/가")} 한 명 이상 있어야 하는데 지금은 나뿐이에요. 다른 사람에게 먼저 ${blockedBy} 역할을 준 뒤 나갈 수 있어요.`,
                  })
                : f.text({
                    en: `${name} is the only ${blockedBy}, and ${place} needs at least one. Give someone else the ${blockedBy} role first, then try again.`,
                    ko: `${place}에는 ${josa(blockedBy, "이/가")} 한 명 이상 있어야 하는데 지금은 ${name}뿐이에요. 다른 사람에게 먼저 ${blockedBy} 역할을 준 뒤 다시 시도해 주세요.`,
                  })}
            </AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogClose render={<Button />}>{f.text({ en: "Got it", ko: "확인" })}</AlertDialogClose>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogTitle>{removeTitle(f, name, place, self)}</AlertDialogTitle>
            <AlertDialogDescription>
              {self
                ? f.text({ en: `You'll lose access to ${place} right away. To come back, you'll need a new invitation.`, ko: `바로 ${place}에 들어올 수 없게 돼요. 다시 들어오려면 새 초대가 필요해요.` })
                : f.text({ en: `${name} loses access to ${place} right away. You can invite them again later.`, ko: `${josa(name, "은/는")} 바로 ${place}에 들어올 수 없게 돼요. 나중에 다시 초대할 수 있어요.` })}
            </AlertDialogDescription>
            {/* An alert, so the failure is read out while focus stays on the button that tries again. */}
            {failed && (
              <Alert tone="danger" aria-labelledby={errorId}>
                <AlertDescription id={errorId}>
                  {self
                    ? f.text({ en: `Couldn't leave ${place}. Check your connection and try again.`, ko: `${place}에서 나가지 못했어요. 연결을 확인하고 다시 시도해 주세요.` })
                    : f.text({ en: `Couldn't remove ${name}. Check your connection and try again.`, ko: `${josa(name, "을/를")} 내보내지 못했어요. 연결을 확인하고 다시 시도해 주세요.` })}
                </AlertDescription>
              </Alert>
            )}
            <AlertDialogFooter>
              <AlertDialogClose render={<Button variant="secondary" disabled={running} focusableWhenDisabled />}>{f.text({ en: "Go back", ko: "돌아가기" })}</AlertDialogClose>
              <Button variant="danger" disabled={running} focusableWhenDisabled onClick={confirm}>
                {running
                  ? self
                    ? f.text({ en: "Leaving…", ko: "나가는 중…" })
                    : f.text({ en: "Removing…", ko: "내보내는 중…" })
                  : self
                    ? f.text({ en: "Leave", ko: "나가기" })
                    : f.text({ en: "Remove", ko: "내보내기" })}
              </Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
