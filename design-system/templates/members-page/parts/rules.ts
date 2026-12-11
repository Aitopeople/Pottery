import type { Invite, Member } from "./types";

/*
 * The rules the page works out from the rows: who is the last member of the guarded role, which invitations
 * have expired, and how many seats are taken. The service still decides (it may refuse what the page allowed);
 * these keep people from asking for what cannot be done, and let the page say why first.
 */

/** The members who are the last of the guarded role: their role cannot change and they cannot be removed. */
export function lastOfGuard<T extends Member>(members: T[], role: string): Set<string> {
  const holders = members.filter((m) => m.role === role);
  return new Set(holders.length === 1 ? [holders[0].id] : []);
}

/** An invitation past its time: it holds no seat, and can only be sent again or revoked. */
export const isExpired = (invite: Invite, now: Date) => invite.expiresAt.getTime() <= now.getTime();

/** Seats taken: every member, and every invitation still waiting to be accepted. */
export function seatsUsed(members: Member[], invites: Invite[], now: Date): number {
  return members.length + invites.filter((i) => !isExpired(i, now)).length;
}

/** An address people can be invited at. Loose on purpose: the invite service checks it for real. */
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
