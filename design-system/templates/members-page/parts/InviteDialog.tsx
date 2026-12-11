import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { MultiValueInput } from "@/components/ui/search-panel";
import { Select } from "@/components/ui/select";
import { formatCount, josa } from "@/lib/format";
import { sample } from "@/lib/sample";
import { isEmail } from "./rules";
import type { InviteOutcome, InviteResult, MemberRole, MembersEntity, MembersServices } from "./types";
import { emailsLabel, invalidEmails, inviteFailedTitle, inviteLabel, inviteRoleLabel, inviteSummary, noSeatsTitle, sendingLabel, sendLabel } from "./words";

export interface InviteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entity: MembersEntity;
  roles: MemberRole[];
  defaultRole: string;
  /** How long an invitation lasts, said under the addresses. */
  expiresInDays: number;
  /** Seats taken and the plan's limit. Without it seats are not counted. */
  seats?: { used: number; limit: number };
  /** Leads to where seats are bought (the billing page). Without it the page only says what to do. */
  onManageSeats?: () => void;
  invite: MembersServices["invite"];
  /** The service answered: the page records the invitations it sent. Called before the dialog shows the results. */
  onInvited: (result: InviteResult, role: string) => void;
}

/*
 * Dialog's popup neither scrolls nor wraps its footer, so at 360px with text at twice its size the buttons left
 * the screen. Until Dialog does it (a note for the merge), this dialog stays within the viewport and scrolls inside.
 */
const fits = "max-h-full overflow-y-auto";

type Phase = { step: "form"; failed: boolean } | { step: "sending" } | { step: "results"; result: InviteResult };

const tones: Record<InviteOutcome, NonNullable<BadgeProps["tone"]>> = { sent: "success", "already-member": "neutral", "already-invited": "neutral", "no-seat": "warning", failed: "danger" };

/**
 * Invites several people at once: their addresses (pasted from anywhere, separated by commas, spaces or new
 * lines), one role for all of them, then what happened to each address. Some addresses not going through is
 * the usual case (already here, already invited, no seat left), so the answer is listed per address and never
 * as one success or one failure. When every address went through, the dialog closes and the page says so.
 */
export function InviteDialog({ open, onOpenChange, entity, roles, defaultRole, expiresInDays, seats, onManageSeats, invite, onInvited }: InviteDialogProps) {
  const fieldId = useId();
  const errorId = useId();
  const seatsId = useId();
  const failedId = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const resultsTitle = useRef<HTMLHeadingElement>(null);
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState(defaultRole);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>({ step: "form", failed: false });

  // Each time it opens, it starts empty: an invitation is a new act, not a draft.
  useEffect(() => {
    if (!open) return;
    setEmails([]);
    setRole(defaultRole);
    setError(null);
    setPhase({ step: "form", failed: false });
  }, [open, defaultRole]);
  // The button that was pressed is gone once the results show: focus goes to what they say.
  useEffect(() => {
    if (phase.step === "results") resultsTitle.current?.focus();
  }, [phase.step]);

  const left = seats && seats.limit - seats.used;
  const roleInfo = roles.find((r) => r.value === role);
  const sending = phase.step === "sending";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const bad = emails.filter((e) => !isEmail(e));
    if (emails.length === 0 || bad.length > 0) {
      setError(
        emails.length === 0
          ? sample({ en: "Enter at least one email address.", ko: "이메일 주소를 하나 이상 적어 주세요." })
          : invalidEmails(bad),
      );
      field.current?.focus();
      return;
    }
    setError(null);
    setPhase({ step: "sending" });
    let result: InviteResult;
    try {
      result = await invite({ emails, role });
    } catch {
      setPhase({ step: "form", failed: true });
      return;
    }
    onInvited(result, role);
    if (result.results.every((r) => r.outcome === "sent")) onOpenChange(false);
    else setPhase({ step: "results", result });
  };

  const outcomeText = (outcome: InviteOutcome) =>
    ({
      sent: sample({ en: "Sent", ko: "보냈어요" }),
      "already-member": sample({ en: "Already joined", ko: `이미 ${josa(entity.ko.noun, "으로/로")} 있어요` }),
      "already-invited": sample({ en: "Already invited", ko: "이미 초대했어요" }),
      "no-seat": sample({ en: "No seat left", ko: "남은 좌석이 없어요" }),
      failed: sample({ en: "Not sent", ko: "보내지 못했어요" }),
    })[outcome];

  if (phase.step === "results") {
    const { results } = phase.result;
    const sent = results.filter((r) => r.outcome === "sent").length;
    // The addresses worth another try: the ones that ran out of seats or failed. The others are already in or invited.
    const again = results.filter((r) => r.outcome === "no-seat" || r.outcome === "failed").map((r) => r.email);
    const noSeat = results.some((r) => r.outcome === "no-seat");
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={fits}>
          <DialogTitle ref={resultsTitle} tabIndex={-1} className="outline-none">
            {inviteSummary(sent, results.length)}
          </DialogTitle>
          <DialogDescription>{sample({ en: "Here's what happened to each address.", ko: "주소마다 어떻게 됐는지 확인해 주세요." })}</DialogDescription>
          <ul className="mt-md flex flex-col gap-sm">
            {results.map((r) => (
              <li key={r.email} className="flex flex-col gap-3xs">
                <span className="flex flex-wrap items-center gap-xs">
                  <span className="text-body-sm text-fg wrap-anywhere">{r.email}</span>
                  <Badge tone={tones[r.outcome]}>{outcomeText(r.outcome)}</Badge>
                </span>
                {r.reason && <span className="text-label-sm text-fg-subtle break-keep">{r.reason}</span>}
              </li>
            ))}
          </ul>
          {noSeat && (
            <div className="mt-md flex flex-col items-start gap-xs">
              <p className="text-body-sm text-fg-subtle break-keep">
                {sample({
                  en: "To invite the rest, add seats, or remove someone or revoke an invitation first.",
                  ko: "나머지를 초대하려면 좌석을 늘리거나, 먼저 누군가를 내보내거나 초대를 취소해 주세요.",
                })}
              </p>
              {onManageSeats && (
                <Button type="button" variant="secondary" size="sm" onClick={onManageSeats}>
                  {sample({ en: "Add seats", ko: "좌석 늘리기" })}
                </Button>
              )}
            </div>
          )}
          <DialogFooter className="flex-wrap">
            {again.length > 0 && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setEmails(again);
                  setPhase({ step: "form", failed: false });
                }}
              >
                {sample({ en: `Edit ${formatCount(again.length, { en: { one: "address", other: "addresses" }, ko: { noun: "주소", counter: "개" } })}`, ko: `주소 ${again.length}개 고치기` })}
              </Button>
            )}
            <DialogClose render={<Button type="button" />}>{sample({ en: "Done", ko: "확인" })}</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // A request on its way finishes before the dialog can close.
        if (!sending) onOpenChange(next);
      }}
    >
      <DialogContent className={fits}>
        <form onSubmit={submit} noValidate>
          <DialogTitle>{inviteLabel(entity)}</DialogTitle>
          <DialogDescription>
            {sample({
              en: `Each address gets an email with a link to join ${entity.place}. The link works for ${expiresInDays} days.`,
              ko: `주소마다 ${entity.place}에 들어오는 링크를 이메일로 보내요. 링크는 ${expiresInDays}일 동안 쓸 수 있어요.`,
            })}
          </DialogDescription>
          <div className="mt-md flex flex-col gap-md">
            {left !== undefined && left <= 0 && (
              <Alert tone="warning" aria-labelledby={seatsId}>
                <AlertTitle id={seatsId}>{noSeatsTitle()}</AlertTitle>
                <AlertDescription>
                  {sample({
                    en: `All ${seats!.limit} seats are taken, counting invitations not yet accepted. Add seats, or remove someone or revoke an invitation, then invite.`,
                    ko: `아직 수락하지 않은 초대까지 좌석 ${seats!.limit}석이 모두 찼어요. 좌석을 늘리거나, 누군가를 내보내거나 초대를 취소한 뒤 초대해 주세요.`,
                  })}
                </AlertDescription>
                {onManageSeats && (
                  <div className="mt-xs">
                    <Button type="button" variant="secondary" size="sm" onClick={onManageSeats}>
                      {sample({ en: "Add seats", ko: "좌석 늘리기" })}
                    </Button>
                  </div>
                )}
              </Alert>
            )}
            {phase.step === "form" && phase.failed && (
              // An alert, so it is read out while focus stays on the button that tries again.
              <Alert tone="danger" aria-labelledby={failedId}>
                <AlertTitle id={failedId}>{inviteFailedTitle()}</AlertTitle>
                <AlertDescription>
                  {sample({
                    en: "Nothing was sent. Check your connection and try again; the addresses are still here.",
                    ko: "아무것도 보내지 않았어요. 연결을 확인하고 다시 시도해 주세요. 적은 주소는 그대로 있어요.",
                  })}
                </AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col gap-2xs">
              <label htmlFor={fieldId} className="text-body-sm font-medium text-fg">
                {emailsLabel()}
              </label>
              <MultiValueInput
                ref={field}
                id={fieldId}
                value={emails}
                onChange={(next) => {
                  setEmails(next);
                  if (error) setError(null);
                }}
                readOnly={sending}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                labels={sample({
                  en: {
                    hint: "Separate addresses with commas, spaces or new lines",
                    count: (count: number, duplicates: number) =>
                      `${formatCount(count, { en: { one: "address", other: "addresses" }, ko: { noun: "주소", counter: "개" } })}${duplicates ? `, ${duplicates} repeated left out` : ""}`,
                  },
                  ko: {
                    hint: "쉼표, 띄어쓰기, 줄바꿈으로 주소를 나눠 주세요",
                    count: (count: number, duplicates: number) => `주소 ${count}개${duplicates ? `, 겹친 ${duplicates}개는 뺐어요` : ""}`,
                  },
                })}
              />
              {error && (
                // Named by its own text, so the alert is found by what it says.
                <p id={errorId} role="alert" aria-labelledby={errorId} className="text-label-sm text-danger-fg wrap-anywhere">
                  {error}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2xs">
              <span aria-hidden className="text-body-sm font-medium text-fg">
                {inviteRoleLabel()}
              </span>
              <Select
                aria-label={inviteRoleLabel()}
                className="w-full"
                options={roles.map((r) => ({ value: r.value, label: r.label }))}
                value={role}
                disabled={sending}
                onValueChange={(next) => next && setRole(next)}
              />
              {roleInfo && (
                <p className="text-label-sm text-fg-subtle break-keep">
                  {roleInfo.description}
                </p>
              )}
            </div>
            {left !== undefined && left > 0 && (
              <p className="text-label-sm text-fg-subtle break-keep">
                {sample({
                  en: `${formatCount(left, { en: { one: "seat", other: "seats" }, ko: { noun: "좌석", counter: "석" } })} left. Each invitation holds a seat until it's accepted or expires.`,
                  ko: `남은 좌석은 ${left}석이에요. 초대는 수락되거나 만료될 때까지 좌석 하나를 차지해요.`,
                })}
              </p>
            )}
          </div>
          <DialogFooter className="flex-wrap">
            <DialogClose render={<Button type="button" variant="secondary" disabled={sending} focusableWhenDisabled />}>{sample({ en: "Cancel", ko: "취소" })}</DialogClose>
            <Button type="submit" disabled={sending} focusableWhenDisabled>
              {sending ? sendingLabel() : sendLabel()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
