import type { ComponentType } from "react";
import { splitValues } from "@/components/ui/search-panel";
import { ToastProvider } from "@/components/ui/toast";
import { formatDate } from "@/lib/format";
import { sample } from "@/lib/sample";
import { content, manyMembers, sampleNow, samples } from "./content";
import { MembersPage } from "./page";
import { isEmail, isExpired, lastOfGuard, seatsUsed } from "./parts/rules";
import type { InviteResult, MembersServices } from "./parts/types";
import {
  blockedTitle,
  emailsLabel,
  invalidEmails,
  inviteFailedTitle,
  inviteLabel,
  inviteRoleLabel,
  invitesSentToast,
  inviteSummary,
  leaveLabel,
  noSeatsTitle,
  removedToast,
  removeLabel,
  removeTitle,
  resendLabel,
  resentToast,
  revokedToast,
  revokeLabel,
  roleChangedToast,
  roleFailedTitle,
  roleFor,
  rolesTableLabel,
  sendingLabel,
  sendLabel,
  tabLabels,
} from "./parts/words";

/** The app's ToastProvider, which the notices that a change is done need. A product wraps the app in it once. */
const withToasts = (Story: ComponentType) => (
  <ToastProvider labels={sample({ en: undefined, ko: { close: "닫기", viewport: "알림" } })}>
    <Story />
  </ToastProvider>
);

/*
 * Stand-in services. The invite one answers per address the way a server would, from the rows: already a
 * member, already invited, no seat left once the seats run out, sent otherwise. The others answer, never answer
 * or fail. A story passes the one it needs; none of them fakes a result the page did not ask for.
 */
const answerInvite = (request: { emails: string[] }): InviteResult => {
  const members = new Set(content.members.map((m) => m.email.toLowerCase()));
  const waiting = new Set(content.invites.filter((i) => !isExpired(i, sampleNow)).map((i) => i.email.toLowerCase()));
  let left = content.seats ? content.seats.limit - seatsUsed(content.members, content.invites, sampleNow) : Number.POSITIVE_INFINITY;
  return {
    results: request.emails.map((email) => {
      const key = email.toLowerCase();
      if (members.has(key)) return { email, outcome: "already-member" as const };
      if (waiting.has(key)) return { email, outcome: "already-invited" as const };
      if (left <= 0) return { email, outcome: "no-seat" as const };
      left -= 1;
      return { email, outcome: "sent" as const };
    }),
  };
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const ok = async () => {
  await wait(200);
};
const never = () => new Promise<never>(() => {});
const fails = async () => {
  await wait(200);
  throw new Error("offline");
};
const services: MembersServices = {
  invite: async (request) => {
    await wait(300);
    return answerInvite(request);
  },
  changeRole: ok,
  removeMember: ok,
  resendInvite: ok,
  revokeInvite: ok,
};
const allow = () => true;

export default {
  title: "Templates/Members page",
  component: MembersPage,
  decorators: [withToasts],
  // Contacts are masked in the Korean stories, where the example has them; English has no such column.
  args: { content, ...services, now: sampleNow, onManageSeats: () => {}, onRevealContact: sample({ en: undefined, ko: allow }) },
};

// The flows name people, roles and addresses from content, and buttons by the page's own words (parts/words.ts),
// so they still find their targets when content.ts is rewritten for another domain.
const roleLabel = (value: string) => content.roles.find((r) => r.value === value)?.label ?? value;
const tabs = tabLabels(content.entity);
const you = content.members.find((m) => m.id === content.you)!;
const lastGuard = lastOfGuard(content.members, content.guard.role);
/** Someone else, whose role can change: the first member who is neither the viewer nor the last of the guarded role. */
const other = content.members.find((m) => m.id !== content.you && !lastGuard.has(m.id))!;
/** A role the other member does not hold, and is not the guarded one. */
const otherRole = content.roles.find((r) => r.value !== other.role && r.value !== content.guard.role) ?? content.roles.find((r) => r.value !== other.role)!;
const expired = content.invites.find((i) => isExpired(i, sampleNow)) ?? content.invites[0];
const waiting = content.invites.find((i) => !isExpired(i, sampleNow)) ?? content.invites[0];
const later = new Date(sampleNow.getTime() + content.invite.expiresInDays * 24 * 3_600_000);

/** A name that must match the whole text; escaped, since under lang:pseudo it comes back bracketed. */
const exactly = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);

const openInvite = { click: { role: "button", name: exactly(inviteLabel(content.entity)) } };
const fillEmails = (value: string) => ({ fill: { label: emailsLabel(), value } });
const send = { click: { role: "button", name: sendLabel() } };
const openTab = (name: string) => ({ click: { role: "tab", name } });

/** Some of these go through and some do not: new people (more than the seats left), one already here, one already invited. */
const mixed = [...samples.newcomers, other.email, waiting.email];
const mixedResult = answerInvite({ emails: mixed }).results;

/** People with mixed roles, the viewer's own row marked "You", the seats, and the tabs with their counts. */
export const Default = {
  tags: ["density-aware", "reflow"],
  keyboardFlow: () => {
    const trigger = openInvite.click;
    const role = { role: "combobox", name: inviteRoleLabel() };
    return [
      { press: "Tab" }, { expectFocus: trigger }, { press: "Enter" },
      { expectFocus: { role: "dialog", name: inviteLabel(content.entity), within: true } },
      { press: "Tab" }, { expectFocus: role }, { press: "Enter" },
      { expectFocus: { role: "listbox", name: /.*/, within: true } },
      { press: "Escape" }, { expectFocus: role }, { press: "Escape" }, { expectFocus: trigger },
    ];
  },
};

/** Only the viewer is here: in place of a one-row table, why inviting helps and the button that does it. */
export const OnlyYou = { args: { content: { ...content, members: [you], invites: [] } } };

/** The first load: the tabs without counts, the real headers over skeleton rows. */
export const Loading = { args: { status: "loading" } };

/** The people could not be loaded: what happened, and Try again, in the tab's place. */
export const LoadError = { args: { status: "error" } };

/** Seen by someone who may not manage: no Invite, roles as text, no row actions, and whom to ask. */
export const ReadOnly = {
  args: { content: { ...content, you: other.id, can: { invite: false, changeRole: false, remove: false } } },
};

/** The worst real rows first: a name and an email of extreme length wrap in their cell; a long subject wraps too. */
export const LongText = { args: { content: { ...content, members: [...samples.longest, ...content.members] } } };

/** A big team: search, the role filter and pagination appear once the people do not fit one page. */
export const ManyMembers = { args: { content: { ...content, members: manyMembers, seats: content.seats && { limit: manyMembers.length + 8 } } } };

/** The search matches no one: the message stands outside the table, repeats the search and offers to clear it. */
export const NoSearchResults = { args: { content: { ...content, members: manyMembers, seats: undefined }, defaultQuery: samples.noMatch } };

/** The invitations tab: two waiting and one expired, which says so and can be sent again (flow). */
export const PendingInvites = {
  flow: () => [openTab(tabs.invites), { waitFor: { role: "button", name: resendLabel(expired.email) } }],
};

/** No invitations waiting: the tab says what will show there (flow). */
export const InvitesEmpty = {
  args: { content: { ...content, invites: [] } },
  flow: () => [openTab(tabs.invites), { waitFor: { role: "heading", name: sample({ en: "No invitations waiting", ko: "기다리는 초대가 없어요" }) } }],
};

/** Addresses that are not email addresses: the field names them and nothing is sent (flow). */
export const InviteInvalid = {
  flow: () => [
    openInvite,
    fillEmails(samples.invalidEmails),
    send,
    { waitFor: { role: "alert", name: invalidEmails(splitValues(samples.invalidEmails).values.filter((v) => !isEmail(v))) } },
  ],
};

/** Some addresses went through and some did not: each address with what happened to it, and why (flow). */
export const InvitePartial = {
  flow: () => [
    openInvite,
    fillEmails(mixed.join("\n")),
    send,
    { waitFor: { role: "dialog", name: inviteSummary(mixedResult.filter((r) => r.outcome === "sent").length, mixedResult.length) } },
  ],
};

/** Sending takes a while: the button says so, and the dialog stays until the service answers (flow). */
export const InviteSending = {
  args: { invite: never },
  flow: () => [openInvite, fillEmails(samples.newcomers[0]), send, { waitFor: { role: "button", name: sendingLabel() } }],
};

/** The service could not be reached: nothing was sent, the dialog says so, and the addresses are still there (flow). */
export const InviteFailed = {
  args: { invite: fails },
  flow: () => [openInvite, fillEmails(samples.newcomers[0]), send, { waitFor: { role: "alert", name: inviteFailedTitle() } }],
};

/** Every address went through: the dialog closes, a toast says how many, and the invitations tab counts them (flow). */
export const InviteSent = {
  flow: () => [openInvite, fillEmails(samples.newcomers[0]), send, { waitFor: { role: "dialog", name: invitesSentToast(1) } }],
};

/** Every seat taken: Invite still opens, and the dialog says no seat is left and what to do (flow). */
export const SeatLimit = {
  args: { content: { ...content, seats: content.seats && { limit: seatsUsed(content.members, content.invites, sampleNow) } } },
  flow: () => [openInvite, { waitFor: { role: "alert", name: noSeatsTitle() } }],
};

/** An expired invitation sent again: a toast says so and when it now expires (flow). */
export const ResendInvite = {
  flow: () => [
    openTab(tabs.invites),
    { click: { role: "button", name: resendLabel(expired.email) } },
    { waitFor: { role: "dialog", name: resentToast(expired.email, formatDate(later, "short")) } },
  ],
};

/** An invitation taken back: it leaves the list, and a toast says so (flow). */
export const RevokeInvite = {
  flow: () => [openTab(tabs.invites), { click: { role: "button", name: revokeLabel(waiting.email) } }, { waitFor: { role: "dialog", name: revokedToast(waiting.email) } }],
};

/** A role changed in the row: it applies at once, and a toast says what changed (flow). */
export const ChangeRole = {
  flow: () => [
    { select: { label: roleFor(other.name), option: exactly(otherRole.label) } },
    { waitFor: { role: "dialog", name: roleChangedToast(other.name, otherRole.label) } },
  ],
};

/** The change failed: the role goes back to what it was, and the page says so (flow). */
export const ChangeRoleFailed = {
  args: { changeRole: fails },
  flow: () => [
    { select: { label: roleFor(other.name), option: exactly(otherRole.label) } },
    { waitFor: { role: "alert", name: roleFailedTitle(other.name, roleLabel(other.role)) } },
  ],
};

/** The last of the guarded role: their role is text with the reason, and leaving says why not and what to do first (flow). */
export const LastAdminBlocked = {
  flow: () => [
    { click: { role: "button", name: leaveLabel(content.entity.place) } },
    { waitFor: { role: "alertdialog", name: blockedTitle(you.name, lastGuard.has(you.id)) } },
  ],
};

/** Removing someone asks first, saying what they lose (flow). */
export const RemoveConfirm = {
  flow: () => [
    { click: { role: "button", name: exactly(removeLabel(other.name)) } },
    { waitFor: { role: "alertdialog", name: removeTitle(other.name, content.entity.place, false) } },
  ],
};

/** Removed: they leave the list, and a toast says so (flow). */
export const RemoveDone = {
  flow: () => [
    { click: { role: "button", name: exactly(removeLabel(other.name)) } },
    { click: { role: "button", name: exactly(sample({ en: "Remove", ko: "내보내기" })) } },
    { waitFor: { role: "dialog", name: removedToast(other.name, content.entity.place, false) } },
  ],
};

/** The roles tab: each role in one line, and what each may do, in words (flow). */
export const Roles = {
  flow: () => [openTab(tabs.roles), { waitFor: { role: "table", name: rolesTableLabel() } }],
};

