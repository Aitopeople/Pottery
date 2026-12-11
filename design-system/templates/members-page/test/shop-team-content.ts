import { sample } from "@/lib/sample";
import type { Invite, Member, MembersContent } from "../parts/types";

/*
 * Another domain for the same page: an online shop's operations team (eval task 17's request). The test swaps it
 * in for content.ts and plays every flow story, so the flows are shown to find their targets through `content`
 * and never through the academy example's words. Not installed with the template.
 */

export interface TeamMember extends Member {
  lastActiveAt?: Date;
  /** The sales channels they look after. */
  channels?: string;
}
export type Row = TeamMember;

export const sampleNow = new Date(2027, 2, 3, 15, 30);
const hoursAgo = (h: number) => new Date(sampleNow.getTime() - h * 3_600_000);
const days = (d: number) => new Date(sampleNow.getTime() + d * 24 * 3_600_000);
const at = (local: string) => `${local}@brightside-goods.test`;

const names = sample({
  en: ["Priya Natarajan", "Tom Okafor", "Lena Fischer", "Marco Bianchi", "Aiko Tanaka"],
  ko: ["오세린", "문태호", "배지수", "남궁현우", "신다은"],
});

const members: TeamMember[] = [
  { id: "u-1", name: names[0], email: at("priya"), role: "owner", lastActiveAt: hoursAgo(1) },
  { id: "u-2", name: names[1], email: at("tom"), role: "ops", lastActiveAt: hoursAgo(3), channels: sample({ en: "Own store, marketplace", ko: "자사몰, 오픈마켓" }) },
  { id: "u-3", name: names[2], email: at("lena"), role: "support", lastActiveAt: hoursAgo(30) },
  { id: "u-4", name: names[3], email: at("marco"), role: "ops", channels: sample({ en: "Marketplace", ko: "오픈마켓" }) },
  { id: "u-5", name: names[4], email: at("aiko"), role: "support", lastActiveAt: hoursAgo(200) },
];

const invites: Invite[] = [
  { id: "v-1", email: at("sam"), role: "support", invitedBy: names[0], sentAt: days(-1), expiresAt: days(2) },
  { id: "v-2", email: at("noor"), role: "ops", invitedBy: names[0], sentAt: days(-6), expiresAt: days(-3) },
];

export const content: MembersContent<TeamMember> = {
  entity: {
    en: { one: "teammate", other: "teammates" },
    ko: { noun: "팀원", counter: "명" },
    place: sample({ en: "Brightside Goods operations", ko: "브라이트사이드 운영팀" }),
  },
  text: {
    title: sample({ en: "Operations team", ko: "운영팀" }),
    searchPlaceholder: sample({ en: "Name, email or channel", ko: "이름, 이메일, 채널 검색" }),
    onlyYou: {
      title: sample({ en: "No teammates yet", ko: "아직 팀원이 없어요" }),
      description: sample({ en: "Invite the people who pack orders and answer customers.", ko: "주문을 포장하고 고객 문의에 답할 사람을 초대해 주세요." }),
      action: sample({ en: "Invite teammates", ko: "팀원 초대하기" }),
    },
  },
  roles: [
    { value: "owner", label: sample({ en: "Owner", ko: "대표" }), description: sample({ en: "Everything, including payouts and the team.", ko: "정산과 팀 관리를 포함해 전부 할 수 있어요." }) },
    { value: "ops", label: sample({ en: "Operations", ko: "운영 담당" }), description: sample({ en: "Orders, shipping and stock.", ko: "주문, 배송, 재고를 맡아요." }) },
    { value: "support", label: sample({ en: "Support", ko: "CS 담당" }), description: sample({ en: "Answers customers and issues refunds up to a limit.", ko: "고객 문의에 답하고 한도 안에서 환불해요." }) },
  ],
  guard: { role: "owner" },
  can: { invite: true, changeRole: true, remove: true },
  you: "u-1",
  fields: [
    { key: "channels", header: sample({ en: "Channels", ko: "담당 채널" }), kind: "text", searchable: true },
    { key: "lastActiveAt", header: sample({ en: "Last seen", ko: "최근 접속" }), kind: "since" },
  ],
  permissions: [
    { id: "orders", label: sample({ en: "Handle orders", ko: "주문 처리" }), roles: ["owner", "ops"] },
    { id: "refunds", label: sample({ en: "Issue refunds", ko: "환불" }), roles: ["owner", "support"] },
    { id: "payouts", label: sample({ en: "See payouts", ko: "정산 보기" }), roles: ["owner"] },
  ],
  invite: { defaultRole: "support", expiresInDays: 3 },
  seats: { limit: 7 },
  contacts: sample({ en: [], ko: [{ member: "u-2", value: "010-1234-0000", masked: "010-****-0000" }] }),
  members,
  invites,
};

export const samples = {
  newcomers: [at("ravi"), at("ines"), at("kofi")],
  invalidEmails: `${at("ravi").replace(/\.test$/, "")}, nobody`,
  longest: [
    {
      id: "u-9",
      name: sample({ en: "Anna-Katharina Schmidt-Oberhausen von Lindenberg", ko: "제갈하늘누리온새미로" }),
      email: at("anna-katharina.schmidt-oberhausen.returns-desk"),
      role: "support",
    },
  ] satisfies TeamMember[],
  noMatch: sample({ en: "Zed Quinn", ko: "가나다" }),
};

export const manyMembers: TeamMember[] = [
  ...members,
  ...Array.from({ length: 14 }, (_, i): TeamMember => ({
    id: `u-${i + 10}`,
    name: sample({ en: `Packer ${i + 1}`, ko: `포장 담당 ${i + 1}` }),
    email: at(`packer${i + 1}`),
    role: "ops",
    lastActiveAt: hoursAgo(i + 2),
  })),
];
