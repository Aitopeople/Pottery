import { sample, sampleLocale } from "@/lib/sample";
import type { Invite, Member, MembersContent } from "./parts/types";

/*
 * The example domain: the people of a private academy's workspace (a director, instructors, the front desk).
 * This is the only file that knows it. To make the page yours, rewrite this file: what the people and the place
 * are called, the roles and what each may do, the role that must always keep one person, what the viewer may do,
 * the extra columns, and the seats. A value the brief does not give is asked about or marked as an assumption,
 * never copied from here.
 */

export interface StaffMember extends Member {
  /** Missing for someone who joined and has not been back. */
  lastActiveAt?: Date;
  /** The classes they teach. Missing for staff who do not teach. */
  subjects?: string;
}

/** The member the page is built for. */
export type Row = StaffMember;

/** The moment the sample is set at: last activity and expiry are counted from it. Stories pass it as `now`. */
export const sampleNow = new Date(2026, 11, 11, 10, 0);
const minutesAgo = (m: number) => new Date(sampleNow.getTime() - m * 60_000);
const daysFromNow = (d: number) => new Date(sampleNow.getTime() + d * 24 * 3_600_000);

// Addresses are not text to translate: chosen by language, never pseudo-translated (they must stay addresses).
const domain = sampleLocale() === "ko" ? "danpung.example" : "maplehill.example";
const at = (local: string) => `${local}@${domain}`;

const staff = sample({
  en: ["Hana Kim", "Seojun Park", "Jimin Lee", "Yuna Choi", "Minho Jung", "Subin Kang", "Dohyun Yoon", "Yerin Han"],
  ko: ["김하나", "박서준", "이지민", "최유나", "정민호", "강수빈", "윤도현", "한예린"],
});

const subjects = sample({
  en: { middle: "Middle school math", high: "High school math", english: "English reading", science: "Science", essay: "Korean essay writing" },
  ko: { middle: "중등 수학", high: "고등 수학", english: "영어 독해", science: "과학", essay: "국어 논술" },
});

/** Eight people: one director (the viewer), five instructors, two at the front desk. One has not been back since joining. */
const members: StaffMember[] = [
  { id: "m-01", name: staff[0], email: at("hana.kim"), role: "director", lastActiveAt: minutesAgo(4) },
  { id: "m-02", name: staff[1], email: at("seojun.park"), role: "instructor", lastActiveAt: minutesAgo(130), subjects: subjects.middle },
  { id: "m-03", name: staff[2], email: at("jimin.lee"), role: "instructor", lastActiveAt: minutesAgo(26 * 60), subjects: subjects.high },
  { id: "m-04", name: staff[3], email: at("yuna.choi"), role: "front-desk", lastActiveAt: minutesAgo(25) },
  { id: "m-05", name: staff[4], email: at("minho.jung"), role: "instructor", lastActiveAt: minutesAgo(22 * 24 * 60), subjects: subjects.english },
  { id: "m-06", name: staff[5], email: at("subin.kang"), role: "front-desk", lastActiveAt: minutesAgo(20 * 60) },
  { id: "m-07", name: staff[6], email: at("dohyun.yoon"), role: "instructor", subjects: subjects.science },
  { id: "m-08", name: staff[7], email: at("yerin.han"), role: "instructor", lastActiveAt: minutesAgo(5 * 24 * 60), subjects: subjects.essay },
];

/** Two invitations waiting and one that expired before it was accepted. */
const invites: Invite[] = [
  { id: "i-01", email: at("nari.moon"), role: "instructor", invitedBy: staff[0], sentAt: daysFromNow(-2), expiresAt: daysFromNow(5) },
  { id: "i-02", email: at("jaewon.lim"), role: "front-desk", invitedBy: staff[0], sentAt: daysFromNow(-1), expiresAt: daysFromNow(6) },
  { id: "i-03", email: at("minseo.oh"), role: "instructor", invitedBy: staff[0], sentAt: daysFromNow(-10), expiresAt: daysFromNow(-3) },
];

export const content: MembersContent<StaffMember> = {
  entity: {
    en: { one: "member", other: "members" },
    ko: { noun: "구성원", counter: "명" },
    place: sample({ en: "Maple Hill Academy", ko: "단풍언덕 수학학원" }),
  },
  text: {
    title: sample({ en: "Members", ko: "구성원" }),
    searchPlaceholder: sample({ en: "Name, email or subject", ko: "이름, 이메일, 담당 과목 검색" }),
    onlyYou: {
      title: sample({ en: "It's just you so far", ko: "아직 나 혼자예요" }),
      description: sample({
        en: "Invite your instructors and front desk so they can see the class schedule, record attendance and answer parents.",
        ko: "강사와 상담 데스크를 초대하면 시간표를 보고, 출결을 입력하고, 학부모 문의에 답할 수 있어요.",
      }),
      action: sample({ en: "Invite instructors", ko: "강사 초대하기" }),
    },
  },
  roles: [
    {
      value: "director",
      label: sample({ en: "Director", ko: "원장" }),
      description: sample({
        en: "Runs the academy: everything instructors and the front desk can do, plus tuition refunds, members and billing.",
        ko: "학원을 운영해요. 강사와 상담 데스크가 하는 일 전부에 더해 수강료 환불, 구성원, 결제를 관리해요.",
      }),
    },
    {
      value: "instructor",
      label: sample({ en: "Instructor", ko: "강사" }),
      description: sample({
        en: "Teaches classes: edits their class schedule, records attendance and grades, and messages parents.",
        ko: "수업을 맡아요. 자기 수업의 시간표를 고치고, 출결과 성적을 입력하고, 학부모에게 연락해요.",
      }),
    },
    {
      value: "front-desk",
      label: sample({ en: "Front desk", ko: "상담 데스크" }),
      description: sample({
        en: "Enrolls students and takes tuition; sees every class schedule but can't change it.",
        ko: "수강 등록과 수강료 수납을 맡아요. 모든 시간표를 볼 수 있지만 고칠 수는 없어요.",
      }),
    },
  ],
  guard: { role: "director" },
  can: { invite: true, changeRole: true, remove: true },
  you: "m-01",
  fields: [
    { key: "subjects", header: sample({ en: "Teaches", ko: "담당 과목" }), kind: "text", searchable: true },
    { key: "lastActiveAt", header: sample({ en: "Last active", ko: "마지막 활동" }), kind: "since" },
  ],
  permissions: [
    { id: "schedule-view", label: sample({ en: "See the class schedule", ko: "시간표 보기" }), roles: ["director", "instructor", "front-desk"] },
    { id: "schedule-edit", label: sample({ en: "Change the class schedule", ko: "시간표 고치기" }), roles: ["director", "instructor"] },
    { id: "attendance", label: sample({ en: "Record attendance and grades", ko: "출결·성적 입력" }), roles: ["director", "instructor"] },
    { id: "tuition", label: sample({ en: "Take tuition", ko: "수강료 수납" }), roles: ["director", "front-desk"] },
    { id: "refunds", label: sample({ en: "Refund tuition", ko: "수강료 환불" }), roles: ["director"] },
    { id: "parents", label: sample({ en: "Message parents", ko: "학부모에게 연락" }), roles: ["director", "instructor", "front-desk"] },
    { id: "members", label: sample({ en: "Invite people and change roles", ko: "구성원 초대·역할 변경" }), roles: ["director"] },
  ],
  invite: { defaultRole: "instructor", expiresInDays: 7 },
  seats: { limit: 12 },
  // A Korean academy keeps its staff's mobile numbers on file, shown only to those allowed. English has none.
  contacts: sample({
    en: [],
    ko: [
      { member: "m-01", value: "010-2481-7730", masked: "010-****-7730" },
      { member: "m-02", value: "010-5532-0918", masked: "010-****-0918" },
      { member: "m-03", value: "010-7710-4426", masked: "010-****-4426" },
      { member: "m-04", value: "010-3349-8102", masked: "010-****-8102" },
      { member: "m-05", value: "010-9025-6637", masked: "010-****-6637" },
      { member: "m-06", value: "010-6618-2290", masked: "010-****-2290" },
      { member: "m-08", value: "010-4107-5583", masked: "010-****-5583" },
    ],
  }),
  members,
  invites,
};

/*
 * Values the stories use beyond the example's rows. The flows read them from here, so a content.ts rewritten
 * for another domain gives its own.
 */

/** Addresses of people not yet here, to invite. */
const newcomers = [at("taeyang.ko"), at("sora.nam"), at("eunji.seo")];

export const samples = {
  newcomers,
  /** What a person types by mistake: an address with no domain ending, and a name with no address. */
  invalidEmails: `${at("sora.nam").replace(/\.example$/, "")}, ${sample({ en: "Taeyang Ko", ko: "고태양" })}`,
  /** The worst real members: a name and an email of extreme length, a long subject, no activity yet. */
  longest: [
    {
      id: "m-31",
      name: sample({ en: "Maximilian Alexander Wolfeschlegelsteinhausen", ko: "남궁하늘별빛가람누리" }),
      email: at("maximilian.alexander.wolfeschlegelsteinhausen.weekend-intensive"),
      role: "instructor",
      subjects: sample({
        en: "AP Calculus BC, AP Statistics and SAT Math (weekend intensive, Gangnam branch)",
        ko: "고등 수학(미적분·확률과 통계)·수능 대비 주말 집중반(강남 분원) 및 경시대회 심화반",
      }),
    },
    {
      id: "m-32",
      name: sample({ en: "Seo-yeon Park-Montgomery", ko: "황보서연" }),
      email: at("sy.pm"),
      role: "front-desk",
      lastActiveAt: minutesAgo(3 * 60),
    },
  ] satisfies StaffMember[],
  /** A search that matches no one. */
  noMatch: sample({ en: "Lucas Bae", ko: "배하람" }),
};

const firstNames = sample({
  en: ["Ara", "Bomin", "Chaewon", "Daeho", "Eunbi", "Gayoung", "Haneul", "Inho"],
  ko: ["아라", "보민", "채원", "대호", "은비", "가영", "하늘", "인호"],
});
const lastNames = sample({ en: ["Song", "Lim", "Oh", "Seo"], ko: ["송", "임", "오", "서"] });
/** The same names in Latin letters, for the addresses. */
const romanized = { first: ["ara", "bomin", "chaewon", "daeho", "eunbi", "gayoung", "haneul", "inho"], last: ["song", "lim", "oh", "seo"] };

/** A big academy: 32 people, enough for search, the role filter and four pages. */
export const manyMembers: StaffMember[] = [
  ...members,
  ...Array.from({ length: 24 }, (_, i): StaffMember => {
    const f = i % firstNames.length;
    const l = Math.floor(i / firstNames.length) % lastNames.length;
    const [first, last] = [firstNames[f], lastNames[l]];
    const subject = Object.values(subjects)[i % 5];
    return {
      id: `m-${String(i + 9).padStart(2, "0")}`,
      name: sample({ en: `${first} ${last}`, ko: `${last}${first}` }),
      email: at(`${romanized.first[f]}.${romanized.last[l]}`),
      role: i % 4 === 3 ? "front-desk" : "instructor",
      lastActiveAt: minutesAgo((i + 1) * 97),
      subjects: i % 4 === 3 ? undefined : subject,
    };
  }),
];
