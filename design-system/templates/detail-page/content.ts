import { sample } from "@/lib/sample";
import type { DetailContent, DetailEvent } from "./parts/types";

/*
 * The example domain: one member account in an online service's back office. This is the only file that
 * knows it. To make the page yours, rewrite this file with your own record: what it is, its states and the
 * moves between them, its fields in groups, its numbers and its history. A value the brief does not give is
 * asked about or marked as an assumption, never copied from here.
 */

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: "active" | "dormant" | "suspended" | "withdrawn";
  tier: string;
  joinedAt: Date;
  /** Null for a member who never signed in after joining. */
  lastSignInAt: Date | null;
  /** Missing until the member enters one. */
  address?: string;
  marketingEmail: boolean;
  marketingSms: boolean;
  /** What the support team noted about the member. */
  note?: string;
  purchases: number;
  /** In won. */
  totalSpent: number;
  points: number;
}

/** The record the page is built for. */
export type Entry = Member;

/** "010-****-5678": the middle digits hidden, the last four kept so a caller can be matched. */
const maskPhone = (phone: string) => phone.replace(/^(\+?\d+)[-\s]?(\d+)[-\s]?(\d{4})$/, (_, a: string, b: string, c: string) => `${a}-${"*".repeat(b.length)}-${c}`);
/** "kim***@example.com": the first three letters of the name kept. */
const maskEmail = (email: string) => email.replace(/^(.{1,3})[^@]*@/, "$1***@");

const member: Member = {
  id: "M-20481",
  name: sample({ en: "Olivia Park", ko: "김하늘" }),
  email: "olivia.park@example.com",
  phone: "010-4821-5678",
  status: "active",
  tier: sample({ en: "Gold", ko: "골드" }),
  joinedAt: new Date(2023, 2, 14),
  lastSignInAt: new Date(2026, 11, 8, 21, 14),
  address: sample({ en: "12 Seongsu-ro 7-gil, Seongdong-gu, Seoul 04780", ko: "서울특별시 성동구 성수이로7길 12 (04780)" }),
  marketingEmail: true,
  marketingSms: false,
  note: sample({
    en: "Asked to be called after 6 PM about deliveries.",
    ko: "배송 관련 연락은 오후 6시 이후 전화로 해 달라고 요청함.",
  }),
  purchases: 38,
  totalSpent: 2_184_500,
  points: 12_400,
};

const events: DetailEvent[] = [
  {
    id: "e5",
    time: new Date(2026, 11, 8, 21, 14),
    actor: sample({ en: "Olivia Park", ko: "김하늘" }),
    text: sample({ en: "Signed in on a new phone", ko: "새 휴대폰에서 로그인함" }),
  },
  {
    id: "e4",
    time: new Date(2026, 10, 30, 10, 5),
    actor: sample({ en: "Ji-woo Han · Customer support", ko: "한지우 · 고객지원팀" }),
    text: sample({ en: "Viewed the phone number to arrange a delivery", ko: "배송 일정 조율을 위해 휴대폰 번호를 조회함" }),
  },
  {
    id: "e3",
    time: new Date(2026, 9, 1, 0, 0),
    actor: sample({ en: "System", ko: "시스템" }),
    text: sample({ en: "Moved the membership tier from Silver to Gold", ko: "회원 등급을 실버에서 골드로 올림" }),
  },
  {
    id: "e2",
    time: new Date(2025, 5, 2, 18, 40),
    actor: sample({ en: "Olivia Park", ko: "김하늘" }),
    text: sample({ en: "Turned off marketing text messages", ko: "마케팅 문자 수신을 거부함" }),
  },
  {
    id: "e1",
    time: new Date(2023, 2, 14, 9, 31),
    actor: sample({ en: "System", ko: "시스템" }),
    text: sample({ en: "Created the account", ko: "회원 가입" }),
  },
];

const agreed = sample({ en: { yes: "Agreed", no: "Not agreed" }, ko: { yes: "동의", no: "거부" } });

export const content: DetailContent<Member> = {
  entity: { en: { one: "member", other: "members" }, ko: { noun: "회원", counter: "명" } },
  title: (m) => m.name,
  recordId: (m) => m.id,
  statusField: "status",
  statuses: [
    { value: "active", label: sample({ en: "Active", ko: "정상" }), tone: "success" },
    {
      value: "dormant",
      label: sample({ en: "Dormant", ko: "휴면" }),
      tone: "warning",
      notice: {
        title: sample({ en: "This account is dormant", ko: "휴면 계정이에요" }),
        description: sample({
          en: "The member hasn't signed in for a year, so their personal data is stored apart. It comes back when they sign in or you restore the account.",
          ko: "1년 동안 로그인하지 않아 개인정보를 따로 보관하고 있어요. 회원이 로그인하거나 휴면을 해제하면 돌아와요.",
        }),
      },
    },
    {
      value: "suspended",
      label: sample({ en: "Suspended", ko: "이용 정지" }),
      tone: "danger",
      notice: {
        title: sample({ en: "This account is suspended", ko: "이용이 정지된 계정이에요" }),
        description: sample({
          en: "The member can't sign in or buy anything until the suspension is lifted.",
          ko: "정지를 해제할 때까지 회원은 로그인하거나 구매할 수 없어요.",
        }),
      },
    },
    {
      value: "withdrawn",
      label: sample({ en: "Withdrawn", ko: "탈퇴" }),
      tone: "neutral",
      notice: {
        title: sample({ en: "This member has left", ko: "탈퇴한 회원이에요" }),
        description: sample({
          en: "Only the records the law requires are kept, and nothing can be changed.",
          ko: "법에서 정한 기록만 남아 있고, 아무것도 바꿀 수 없어요.",
        }),
      },
    },
  ],
  transitions: [
    {
      id: "restore",
      label: sample({ en: "Restore account", ko: "휴면 해제" }),
      from: ["dormant"],
      to: "active",
      pending: sample({ en: "Restoring…", ko: "해제하는 중…" }),
      done: sample({ en: "Restored the account", ko: "휴면을 해제했어요" }),
      failed: sample({ en: "Couldn't restore the account. Try again.", ko: "휴면을 해제하지 못했어요. 다시 시도해 주세요." }),
    },
    {
      id: "lift",
      label: sample({ en: "Lift suspension", ko: "정지 해제" }),
      from: ["suspended"],
      to: "active",
      confirm: {
        title: sample({ en: "Lift the suspension?", ko: "이용 정지를 해제할까요?" }),
        description: sample({
          en: "The member can sign in and buy again right away.",
          ko: "회원이 바로 다시 로그인하고 구매할 수 있어요.",
        }),
        action: sample({ en: "Lift it", ko: "해제하기" }),
      },
      pending: sample({ en: "Lifting…", ko: "해제하는 중…" }),
      done: sample({ en: "Lifted the suspension", ko: "이용 정지를 해제했어요" }),
      failed: sample({ en: "Couldn't lift the suspension. Try again.", ko: "이용 정지를 해제하지 못했어요. 다시 시도해 주세요." }),
    },
    {
      id: "suspend",
      label: sample({ en: "Suspend member", ko: "이용 정지" }),
      from: ["active", "dormant"],
      to: "suspended",
      tone: "danger",
      confirm: {
        title: sample({ en: "Suspend this member?", ko: "이 회원의 이용을 정지할까요?" }),
        description: sample({
          en: "They'll be signed out at once and can't sign in or buy until you lift the suspension. You can lift it at any time.",
          ko: "회원은 바로 로그아웃되고, 정지를 해제할 때까지 로그인하거나 구매할 수 없어요. 언제든 해제할 수 있어요.",
        }),
        action: sample({ en: "Suspend account", ko: "정지하기" }),
      },
      pending: sample({ en: "Suspending…", ko: "정지하는 중…" }),
      done: sample({ en: "Suspended the member", ko: "이용을 정지했어요" }),
      failed: sample({ en: "Couldn't suspend the member. Try again.", ko: "이용을 정지하지 못했어요. 다시 시도해 주세요." }),
    },
  ],
  figures: {
    label: sample({ en: "Purchases and points", ko: "구매와 적립금" }),
    items: [
      { key: "purchases", label: sample({ en: "Purchases", ko: "구매 횟수" }), format: "number" },
      { key: "totalSpent", label: sample({ en: "Total spent", ko: "누적 구매 금액" }), format: "currency" },
      { key: "points", label: sample({ en: "Points", ko: "적립금" }), format: "number", hint: sample({ en: "1 point is 1 won", ko: "1포인트는 1원" }) },
    ],
  },
  sections: [
    {
      id: "account",
      title: sample({ en: "Account", ko: "계정 정보" }),
      fields: [
        { key: "id", term: sample({ en: "Member ID", ko: "회원 번호" }), kind: "id" },
        { key: "tier", term: sample({ en: "Membership tier", ko: "회원 등급" }), kind: "text" },
        { key: "joinedAt", term: sample({ en: "Joined", ko: "가입일" }), kind: "date" },
        { key: "lastSignInAt", term: sample({ en: "Last signed in", ko: "최근 로그인" }), kind: "datetime" },
        { key: "note", term: sample({ en: "Support note", ko: "상담 메모" }), kind: "text", span: "full" },
      ],
    },
    {
      id: "contact",
      title: sample({ en: "Contact", ko: "연락처" }),
      fields: [
        { key: "email", term: sample({ en: "Email", ko: "이메일" }), kind: "text", personal: { mask: maskEmail } },
        { key: "phone", term: sample({ en: "Phone number", ko: "휴대폰 번호" }), kind: "text", personal: { mask: maskPhone } },
        { key: "address", term: sample({ en: "Address", ko: "주소" }), kind: "text", span: "full" },
      ],
    },
    {
      id: "consent",
      title: sample({ en: "Marketing consent", ko: "마케팅 수신 동의" }),
      fields: [
        { key: "marketingEmail", term: sample({ en: "Email", ko: "이메일" }), kind: "boolean", yesNo: agreed },
        { key: "marketingSms", term: sample({ en: "Text messages", ko: "문자" }), kind: "boolean", yesNo: agreed },
      ],
    },
  ],
  activity: {
    title: sample({ en: "Activity", ko: "활동 기록" }),
    empty: sample({ en: "Nothing has happened to this account yet.", ko: "아직 이 계정에 남은 기록이 없어요." }),
    events,
  },
  text: {
    heading: sample({ en: "Member details", ko: "회원 상세" }),
    back: { label: sample({ en: "Go to the member list", ko: "회원 목록으로 가기" }), href: "/members" },
    notFound: {
      title: sample({ en: "We can't find this member", ko: "회원을 찾을 수 없어요" }),
      description: sample({
        en: "The account may have been deleted, or the link is wrong. Search for the member in the list instead.",
        ko: "삭제된 계정이거나 링크가 잘못됐을 수 있어요. 회원 목록에서 찾아 보세요.",
      }),
    },
    forbidden: {
      title: sample({ en: "You can't see this member", ko: "이 회원 정보를 볼 권한이 없어요" }),
      description: sample({
        en: "Member details are open to the customer support team. Ask your admin for access.",
        ko: "회원 정보는 고객지원팀만 볼 수 있어요. 관리자에게 권한을 요청해 주세요.",
      }),
    },
  },
  record: member,
};

/** For the stories: the same member in each state, at its longest, and with nothing optional filled in. */
export const samples = {
  dormant: { ...member, status: "dormant", lastSignInAt: new Date(2025, 10, 2, 8, 12) } satisfies Member,
  suspended: { ...member, status: "suspended" } satisfies Member,
  withdrawn: { ...member, status: "withdrawn" } satisfies Member,
  /** The longest real values: a long name, a company email, a long address and note, a nine-figure total. */
  longest: {
    ...member,
    name: sample({ en: "Maximilian Alexander Wolfeschlegelsteinhausen-Park", ko: "남궁하늘별빛가람누리" }),
    email: "maximilian.wolfeschlegelsteinhausen.procurement@northwind-trading-international.co.kr",
    address: sample({
      en: "Northwind Trading Company International, 18th floor, 1205 Teheran-ro, Gangnam-gu, Seoul 06164, Republic of Korea",
      ko: "서울특별시 강남구 테헤란로 1205 노스윈드글로벌트레이딩빌딩 18층 해외영업본부 수출입통관팀 (06164)",
    }),
    note: sample({
      en: "Buys for a company account. Invoices must go to the procurement team, not the member; call the front desk first and ask for the procurement manager on duty. Deliveries only on weekdays between 10 AM and 4 PM through the loading dock at the back of the building.",
      ko: "법인 구매 고객. 세금계산서는 회원 본인이 아니라 구매팀으로 보내야 하며, 먼저 안내 데스크에 전화해 당일 구매 담당자를 찾아야 함. 배송은 평일 오전 10시~오후 4시 사이에만, 건물 뒤편 하역장으로.",
    }),
    totalSpent: 1_234_567_890,
  } satisfies Member,
  /** A member who joined and never came back: no sign-in, no address, no note, no activity. */
  sparse: {
    ...member,
    id: "M-20517",
    name: sample({ en: "Noah Kim", ko: "이도윤" }),
    lastSignInAt: null,
    address: undefined,
    note: undefined,
    purchases: 0,
    totalSpent: 0,
    points: 0,
  } satisfies Member,
} as const;
