import { formatCount, josa } from "@/lib/format";
import { sample } from "@/lib/sample";
import type { MembersEntity } from "./types";

/*
 * The page's own sentences, written from what content.ts calls the people, the place and the roles. They are
 * here, not inline, because the stories' flows find buttons and dialogs by the same words: a flow that names
 * "Remove Jimin Lee" through these functions still finds it after content.ts is rewritten for another domain.
 */

/** Invitations counted: "3 invitations", "초대 3건". The page's word, the same in every domain. */
export const invitations = { en: { one: "invitation", other: "invitations" }, ko: { noun: "초대", counter: "건" } };

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** The header's one action and the invite dialog's title: "Invite members", "구성원 초대". */
export const inviteLabel = (entity: MembersEntity) => sample({ en: `Invite ${entity.en.other}`, ko: `${entity.ko.noun} 초대` });

/** The tabs, without their counts (the count is part of the tab's name, after these words). */
export const tabLabels = (entity: MembersEntity) => ({
  members: sample({ en: capitalize(entity.en.other), ko: entity.ko.noun }),
  invites: sample({ en: "Pending invitations", ko: "초대 대기" }),
  roles: sample({ en: "Roles", ko: "역할" }),
});

/** A member's role control: "Role for Jimin Lee". */
export const roleFor = (name: string) => sample({ en: `Role for ${name}`, ko: `${name}의 역할` });

/** Why the last member of the guarded role keeps it, under their role. */
export const guardNote = (role: string) =>
  sample({ en: `The only ${role}. Give someone else this role first.`, ko: `${josa(role, "이/가")} 한 명뿐이에요. 다른 사람에게 먼저 이 역할을 주세요.` });

/** The row's button that removes a member: "Remove Jimin Lee". Its visible text is the first word. */
export const removeLabel = (name: string) => sample({ en: `Remove ${name}`, ko: `${name} 내보내기` });
/** The viewer's own row: "Leave Maple Hill Academy". */
export const leaveLabel = (place: string) => sample({ en: `Leave ${place}`, ko: `${place}에서 나가기` });

/** The dialog that says the last member of the guarded role cannot go: its title. */
export const blockedTitle = (name: string, self: boolean) =>
  self ? sample({ en: "You can't leave yet", ko: "아직 나갈 수 없어요" }) : sample({ en: `Can't remove ${name}`, ko: `${josa(name, "을/를")} 내보낼 수 없어요` });

/** Asked before removing someone: "Remove Jimin Lee from Maple Hill Academy?". */
export const removeTitle = (name: string, place: string, self: boolean) =>
  self ? sample({ en: `Leave ${place}?`, ko: `${place}에서 나갈까요?` }) : sample({ en: `Remove ${name} from ${place}?`, ko: `${josa(name, "을/를")} ${place}에서 내보낼까요?` });

/** The toast after removing someone. */
export const removedToast = (name: string, place: string, self: boolean) =>
  self ? sample({ en: `You left ${place}`, ko: `${place}에서 나갔어요` }) : sample({ en: `Removed ${name} from ${place}`, ko: `${josa(name, "을/를")} 내보냈어요` });

/** The toast after a role changed. */
export const roleChangedToast = (name: string, role: string) =>
  sample({ en: `${name} is now ${role}`, ko: `${name}의 역할을 ${josa(role, "으로/로")} 바꿨어요` });

/** The alert after a role change failed: the role went back, and the page says so. */
export const roleFailedTitle = (name: string, role: string) =>
  sample({ en: `Couldn't change ${name}'s role. It's still ${role}`, ko: `${name}의 역할을 바꾸지 못해서 ${josa(role, "으로/로")} 그대로 두었어요` });

/** An invitation's two buttons, named by its address. */
export const resendLabel = (email: string) => sample({ en: `Resend invitation to ${email}`, ko: `${email} 초대 다시 보내기` });
export const revokeLabel = (email: string) => sample({ en: `Revoke invitation to ${email}`, ko: `${email} 초대 취소` });

export const resentToast = (email: string, expires: string) =>
  sample({ en: `Sent the invitation to ${email} again. It expires ${expires}`, ko: `${email} 주소로 초대를 다시 보냈어요. ${expires}에 만료돼요` });
export const revokedToast = (email: string) => sample({ en: `Revoked the invitation to ${email}`, ko: `${email} 초대를 취소했어요` });

/** The toast when every address was invited: "Sent 2 invitations". */
export const invitesSentToast = (count: number) =>
  sample({ en: `Sent ${formatCount(count, invitations)}`, ko: `${josa(formatCount(count, invitations), "을/를")} 보냈어요` });

/** The invite dialog's title once some addresses were not invited: "Sent 2 of 5 invitations". */
export const inviteSummary = (sent: number, total: number) =>
  sent === 0
    ? sample({ en: `Couldn't send any of the ${formatCount(total, invitations)}`, ko: `${formatCount(total, invitations)} 가운데 보낸 초대가 없어요` })
    : sample({ en: `Sent ${sent} of ${formatCount(total, invitations)}`, ko: `${formatCount(total, invitations)} 가운데 ${sent}${josa(invitations.ko.counter, "을/를")} 보냈어요` });

/** The invite dialog's button, and what it says while the service works. */
export const sendLabel = () => sample({ en: "Send invitations", ko: "초대 보내기" });
export const sendingLabel = () => sample({ en: "Sending…", ko: "보내는 중…" });

/** The invite dialog's field for addresses. */
export const emailsLabel = () => sample({ en: "Email addresses", ko: "이메일 주소" });
/** Under the addresses, when some are not email addresses: each one named. */
export const invalidEmails = (bad: string[]) =>
  sample({ en: `Check ${bad.length === 1 ? "this address" : "these addresses"}: ${bad.join(", ")}`, ko: `이메일 주소를 확인해 주세요: ${bad.join(", ")}` });

/** The invite dialog's role. */
export const inviteRoleLabel = () => sample({ en: "Role", ko: "역할" });

/** The alert in the invite dialog when the service could not be reached. */
export const inviteFailedTitle = () => sample({ en: "Couldn't send the invitations", ko: "초대를 보내지 못했어요" });

/** The alert in the invite dialog when every seat is taken. */
export const noSeatsTitle = () => sample({ en: "No seats left", ko: "남은 좌석이 없어요" });

/** The roles table's name. */
export const rolesTableLabel = () => sample({ en: "What each role can do", ko: "역할별로 할 수 있는 일" });
