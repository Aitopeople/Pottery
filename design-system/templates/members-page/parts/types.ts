import type { ListEntity } from "../../shared/parts/list/types";

/*
 * The shape of a members page's content (content.ts). Generic over the member, so a project's own people
 * type-check against the same shape. The columns are a pattern (who, their role, when they were last here);
 * what a project adds is in `fields`. The parts and the page read these values; only content.ts knows the
 * example domain.
 */

/**
 * What one person in the list is, counted in both languages ("8 members", "구성원 8명"), and the name of the
 * place they belong to (the workspace, the team). The page writes its sentences from these: "Invite members",
 * "Remove Jimin Lee from Maple Hill Academy?".
 */
export interface MembersEntity extends ListEntity {
  place: string;
}

/** One person in the workspace. A project's own member type extends this. */
export interface Member {
  id: string;
  name: string;
  email: string;
  /** A role's `value`. */
  role: string;
}

/** An invitation sent and not yet accepted. Past `expiresAt` it is expired: it still shows, to be sent again. */
export interface Invite {
  id: string;
  email: string;
  role: string;
  /** The name of the person who sent it. */
  invitedBy: string;
  sentAt: Date;
  expiresAt: Date;
}

/** A role a person can hold, and in one line what it lets them do. */
export interface MemberRole {
  value: string;
  label: string;
  description: string;
}

/**
 * A column besides the person and the role. `since` writes a moment as time ago ("3 days ago"), `date` as the
 * date it falls on in the app's time zone, `text` as it is; a missing value says so in words.
 */
export interface MemberField<T> {
  key: keyof T & string;
  header: string;
  /** `date` and `since` are moments, in the PotteryProvider's time zone; `day` is a calendar date, which no time zone moves. */
  kind: "text" | "day" | "date" | "since";
  /** The search box looks through this field too (name and email always are). */
  searchable?: boolean;
}

/** One thing a role may or may not do, a row of the roles table. */
export interface MemberPermission {
  id: string;
  label: string;
  /** The roles (`value`s) that may. */
  roles: string[];
}

/**
 * A personal value of a member shown behind MaskedValue (the Korean example's phone numbers). Mask it on the
 * server: whatever is loaded with the page can be read there, hidden or not.
 */
export interface MemberContactValue {
  member: string;
  /** What shows while hidden: "010-****-7730". */
  masked: string;
}

export interface MembersContent<T extends Member = Member> {
  entity: MembersEntity;
  text: {
    /** The page's h1. */
    title: string;
    /** What the search box looks through, in the words people use. */
    searchPlaceholder: string;
    /** Only the viewer is here: why inviting helps, and the button that opens the invite dialog. */
    onlyYou: { title: string; description: string; action: string };
  };
  /** The roles, from the most rights to the fewest. */
  roles: MemberRole[];
  /** The role that must always keep at least one member: the last one can be neither changed nor removed. */
  guard: { role: string };
  /** What the person looking at the page may do. Without a right its controls are not there, and the page says whom to ask. */
  can: { invite: boolean; changeRole: boolean; remove: boolean };
  /** The viewer's own member id: their row says "You", and removing it is leaving. */
  you: string;
  /** Columns after the role, in the order people scan them. */
  fields: MemberField<T>[];
  /** What each role may do, for the roles tab. Without it there is no roles tab. */
  permissions?: MemberPermission[];
  /** What an invitation asks for and how long it lasts. */
  invite: { defaultRole: string; expiresInDays: number };
  /** The plan's seats. Pending invitations hold a seat until they are accepted or expire. Without it seats are not counted. */
  seats?: { limit: number };
  /** Masked personal values, by member: the Korean example's phone numbers. Empty in English. `revealContact` gives the full one. */
  contacts: MemberContactValue[];
  members: T[];
  invites: Invite[];
}

/** What the invite service answers for each address. */
export type InviteOutcome = "sent" | "already-member" | "already-invited" | "no-seat" | "failed";

export interface InviteResult {
  results: { email: string; outcome: InviteOutcome; reason?: string }[];
}

/** The services the page calls. Each rejects when it could not be reached; a refusal the service decided is a resolved value. */
export interface MembersServices {
  invite: (request: { emails: string[]; role: string }) => Promise<InviteResult>;
  changeRole: (memberId: string, role: string) => Promise<void>;
  removeMember: (memberId: string) => Promise<void>;
  resendInvite: (inviteId: string) => Promise<void>;
  revokeInvite: (inviteId: string) => Promise<void>;
  /**
   * A member's full contact. The server checks that the viewer may see it, logs the view, and answers the value, or
   * `null` when they may not. Without it contacts stay masked.
   */
  revealContact?: (memberId: string) => Promise<string | null>;
}
