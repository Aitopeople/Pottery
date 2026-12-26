import { josa, type Format } from "@/lib/format";
import type { MembersEntity } from "./types";

/*
 * The page's own sentences, written from what content.ts calls the people, the place and the roles. They are
 * here, not inline, because the stories' flows find buttons and dialogs by the same words: a flow that names
 * "Remove Jimin Lee" through these functions still finds it after content.ts is rewritten for another domain. Each takes the
 * page's `Format` first (`useFormat()`, or `createFormat()` in a story).
 */

/** Invitations counted: "3 invitations", "초대 3건". The page's word, the same in every domain. */
export const invitations = { en: { one: "invitation", other: "invitations" }, ko: { noun: "초대", counter: "건" } };

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** The header's one action and the invite dialog's title: "Invite members", "구성원 초대". */
export const inviteLabel = (f: Format, entity: MembersEntity) => f.text({ en: `Invite ${entity.en.other}`, ko: `${entity.ko.noun} 초대` });

/** The tabs, without their counts (the count is part of the tab's name, after these words). */
export const tabLabels = (f: Format, entity: MembersEntity) => ({
  members: f.text({ en: capitalize(entity.en.other), ko: entity.ko.noun }),
  invites: f.text({ en: "Pending invitations", ko: "초대 대기" }),
  roles: f.text({ en: "Roles", ko: "역할" }),
});

/** A member's role control: "Role for Jimin Lee". */
export const roleFor = (f: Format, name: string) => f.text({ en: `Role for ${name}`, ko: `${name}의 역할` });

/** Why the last member of the guarded role keeps it, under their role. */
export const guardNote = (f: Format, role: string) =>
  f.text({ en: `The only ${role}. Give someone else this role first.`, ko: `${josa(role, "이/가")} 한 명뿐이에요. 다른 사람에게 먼저 이 역할을 주세요.` });

/** The row's button that removes a member: "Remove Jimin Lee". Its visible text is the first word. */
export const removeLabel = (f: Format, name: string) => f.text({ en: `Remove ${name}`, ko: `${name} 내보내기` });
/** The viewer's own row: "Leave Maple Hill Academy". */
export const leaveLabel = (f: Format, place: string) => f.text({ en: `Leave ${place}`, ko: `${place}에서 나가기` });

/** The dialog that says the last member of the guarded role cannot go: its title. */
export const blockedTitle = (f: Format, name: string, self: boolean) =>
  self ? f.text({ en: "You can't leave yet", ko: "아직 나갈 수 없어요" }) : f.text({ en: `Can't remove ${name}`, ko: `${josa(name, "을/를")} 내보낼 수 없어요` });

/** Asked before removing someone: "Remove Jimin Lee from Maple Hill Academy?". */
export const removeTitle = (f: Format, name: string, place: string, self: boolean) =>
  self ? f.text({ en: `Leave ${place}?`, ko: `${place}에서 나갈까요?` }) : f.text({ en: `Remove ${name} from ${place}?`, ko: `${josa(name, "을/를")} ${place}에서 내보낼까요?` });

/** The toast after removing someone. */
export const removedToast = (f: Format, name: string, place: string, self: boolean) =>
  self ? f.text({ en: `You left ${place}`, ko: `${place}에서 나갔어요` }) : f.text({ en: `Removed ${name} from ${place}`, ko: `${josa(name, "을/를")} 내보냈어요` });

/** The toast after a role changed. */
export const roleChangedToast = (f: Format, name: string, role: string) =>
  f.text({ en: `${name} is now ${role}`, ko: `${name}의 역할을 ${josa(role, "으로/로")} 바꿨어요` });

/** The alert after a role change failed: the role went back, and the page says so. */
export const roleFailedTitle = (f: Format, name: string, role: string) =>
  f.text({ en: `Couldn't change ${name}'s role. It's still ${role}`, ko: `${name}의 역할을 바꾸지 못해서 ${josa(role, "으로/로")} 그대로 두었어요` });

/** An invitation's two buttons, named by its address. */
export const resendLabel = (f: Format, email: string) => f.text({ en: `Resend invitation to ${email}`, ko: `${email} 초대 다시 보내기` });
export const revokeLabel = (f: Format, email: string) => f.text({ en: `Revoke invitation to ${email}`, ko: `${email} 초대 취소` });

export const resentToast = (f: Format, email: string, expires: string) =>
  f.text({ en: `Sent the invitation to ${email} again. It expires ${expires}`, ko: `${email} 주소로 초대를 다시 보냈어요. ${expires}에 만료돼요` });
export const revokedToast = (f: Format, email: string) => f.text({ en: `Revoked the invitation to ${email}`, ko: `${email} 초대를 취소했어요` });

/** The toast when every address was invited: "Sent 2 invitations". */
export const invitesSentToast = (f: Format, count: number) =>
  f.text({ en: `Sent ${f.count(count, invitations)}`, ko: `${josa(f.count(count, invitations), "을/를")} 보냈어요` });

/** The invite dialog's title once some addresses were not invited: "Sent 2 of 5 invitations". */
export const inviteSummary = (f: Format, sent: number, total: number) =>
  sent === 0
    ? f.text({ en: `Couldn't send any of the ${f.count(total, invitations)}`, ko: `${f.count(total, invitations)} 가운데 보낸 초대가 없어요` })
    : f.text({ en: `Sent ${sent} of ${f.count(total, invitations)}`, ko: `${f.count(total, invitations)} 가운데 ${sent}${josa(invitations.ko.counter, "을/를")} 보냈어요` });

/** The invite dialog's button, and what it says while the service works. */
export const sendLabel = (f: Format) => f.text({ en: "Send invitations", ko: "초대 보내기" });
export const sendingLabel = (f: Format) => f.text({ en: "Sending…", ko: "보내는 중…" });

/** The invite dialog's field for addresses. */
export const emailsLabel = (f: Format) => f.text({ en: "Email addresses", ko: "이메일 주소" });
/** Under the addresses, when some are not email addresses: each one named. */
export const invalidEmails = (f: Format, bad: string[]) =>
  f.text({ en: `Check ${bad.length === 1 ? "this address" : "these addresses"}: ${bad.join(", ")}`, ko: `이메일 주소를 확인해 주세요: ${bad.join(", ")}` });

/** The invite dialog's role. */
export const inviteRoleLabel = (f: Format) => f.text({ en: "Role", ko: "역할" });

/** The alert in the invite dialog when the service could not be reached. */
export const inviteFailedTitle = (f: Format) => f.text({ en: "Couldn't send the invitations", ko: "초대를 보내지 못했어요" });

/** The alert in the invite dialog when every seat is taken. */
export const noSeatsTitle = (f: Format) => f.text({ en: "No seats left", ko: "남은 좌석이 없어요" });

/** The roles table's name. */
export const rolesTableLabel = (f: Format) => f.text({ en: "What each role can do", ko: "역할별로 할 수 있는 일" });
