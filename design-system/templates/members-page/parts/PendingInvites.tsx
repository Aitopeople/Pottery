import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { useFormat } from "@/components/ui/pottery-provider";
import { isExpired } from "./rules";
import type { Invite, MemberRole } from "./types";
import { resendLabel, revokeLabel, sendingLabel } from "./words";

export interface PendingInvitesProps {
  /** The table's name for screen readers. */
  label: string;
  invites: Invite[];
  roles: MemberRole[];
  now: Date;
  /** The viewer may invite: each row gets Resend and Revoke. */
  manage: boolean;
  /** The invitation being sent again or revoked: its buttons wait. */
  busy?: string | null;
  onResend: (invite: Invite) => void;
  onRevoke: (invite: Invite) => void;
  loading?: boolean;
  loadingLabel: string;
}

/**
 * Invitations sent and not yet accepted: to whom, as what, from whom, when, and until when. An expired one stays
 * in the list, marked in words, so "I invited them, why aren't they here?" has its answer and its fix (send it
 * again). Revoking takes an invitation back; inviting the address again undoes it, so it does not ask first.
 */
export function PendingInvites({ label, invites, roles, now, manage, busy, onResend, onRevoke, loading, loadingLabel }: PendingInvitesProps) {
  const f = useFormat();
  const roleLabel = (value: string) => roles.find((r) => r.value === value)?.label ?? value;
  return (
    <DataTable
      surface="outlined"
      aria-label={label}
      labels={{ loading: loadingLabel }}
      getRowId={(i) => i.id}
      rows={invites}
      sort={null}
      loading={loading}
      columns={[
        {
          key: "email",
          header: f.text({ en: "Email", ko: "이메일" }),
          cell: (i) => <span className="block min-w-[12rem] text-body-sm text-fg wrap-anywhere">{i.email}</span>,
        },
        { key: "role", header: f.text({ en: "Role", ko: "역할" }), cell: (i) => roleLabel(i.role) },
        { key: "invitedBy", header: f.text({ en: "Invited by", ko: "보낸 사람" }), cell: (i) => <span className="break-keep">{i.invitedBy}</span> },
        { key: "sentAt", header: f.text({ en: "Sent", ko: "보낸 날" }), cell: (i) => <span className="whitespace-nowrap">{f.date(i.sentAt, "short")}</span> },
        {
          key: "expiresAt",
          header: f.text({ en: "Expires", ko: "만료" }),
          cell: (i) =>
            isExpired(i, now) ? (
              <span className="flex flex-wrap items-center gap-xs whitespace-nowrap">
                <Badge tone="warning">{f.text({ en: "Expired", ko: "만료됨" })}</Badge>
                <span className="text-label-sm text-fg-subtle">{f.date(i.expiresAt, "short")}</span>
              </span>
            ) : (
              <span className="whitespace-nowrap">{f.date(i.expiresAt, "short")}</span>
            ),
        },
        ...(manage
          ? [
              {
                key: "actions",
                header: <span className="sr-only">{f.text({ en: "Actions", ko: "작업" })}</span>,
                align: "right" as const,
                cell: (i: Invite) => (
                  <span className="flex justify-end gap-xs">
                    <Button variant="secondary" size="sm" aria-label={busy === i.id ? undefined : resendLabel(f, i.email)} disabled={busy === i.id} focusableWhenDisabled onClick={() => onResend(i)}>
                      {busy === i.id ? sendingLabel(f) : f.text({ en: "Resend", ko: "다시 보내기" })}
                    </Button>
                    <Button variant="ghost" size="sm" aria-label={revokeLabel(f, i.email)} disabled={busy === i.id} focusableWhenDisabled onClick={() => onRevoke(i)}>
                      {f.text({ en: "Revoke", ko: "초대 취소" })}
                    </Button>
                  </span>
                ),
              },
            ]
          : []),
      ]}
    />
  );
}
