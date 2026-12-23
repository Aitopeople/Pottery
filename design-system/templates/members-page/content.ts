import type { Format } from "@/lib/format";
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
const at = (f: Format, local: string) => `${local}@${f.locale === "ko" ? "danpung.example" : "maplehill.example"}`;

const staff = {
  en: ["Hana Kim", "Seojun Park", "Jimin Lee", "Yuna Choi", "Minho Jung", "Subin Kang", "Dohyun Yoon", "Yerin Han"],
  ko: ["김하나", "박서준", "이지민", "최유나", "정민호", "강수빈", "윤도현", "한예린"],
};

const subjects = {
  en: { middle: "Middle school math", high: "High school math", english: "English reading", science: "Science", essay: "Korean essay writing" },
  ko: { middle: "중등 수학", high: "고등 수학", english: "영어 독해", science: "과학", essay: "국어 논술" },
};

/** Eight people: one director (the viewer), five instructors, two at the front desk. One has not been back since joining. */
const membersIn = (f: Format): StaffMember[] => [
  { id: "m-01", name: f.text(staff)[0], email: at(f, "hana.kim"), role: "director", lastActiveAt: minutesAgo(4) },
  { id: "m-02", name: f.text(staff)[1], email: at(f, "seojun.park"), role: "instructor", lastActiveAt: minutesAgo(130), subjects: f.text(subjects).middle },
  { id: "m-03", name: f.text(staff)[2], email: at(f, "jimin.lee"), role: "instructor", lastActiveAt: minutesAgo(26 * 60), subjects: f.text(subjects).high },
  { id: "m-04", name: f.text(staff)[3], email: at(f, "yuna.choi"), role: "front-desk", lastActiveAt: minutesAgo(25) },
  { id: "m-05", name: f.text(staff)[4], email: at(f, "minho.jung"), role: "instructor", lastActiveAt: minutesAgo(22 * 24 * 60), subjects: f.text(subjects).english },
  { id: "m-06", name: f.text(staff)[5], email: at(f, "subin.kang"), role: "front-desk", lastActiveAt: minutesAgo(20 * 60) },
  { id: "m-07", name: f.text(staff)[6], email: at(f, "dohyun.yoon"), role: "instructor", subjects: f.text(subjects).science },
  { id: "m-08", name: f.text(staff)[7], email: at(f, "yerin.han"), role: "instructor", lastActiveAt: minutesAgo(5 * 24 * 60), subjects: f.text(subjects).essay },
];

/** Two invitations waiting and one that expired before it was accepted. */
const invitesIn = (f: Format): Invite[] => [
  { id: "i-01", email: at(f, "nari.moon"), role: "instructor", invitedBy: f.text(staff)[0], sentAt: daysFromNow(-2), expiresAt: daysFromNow(5) },
  { id: "i-02", email: at(f, "jaewon.lim"), role: "front-desk", invitedBy: f.text(staff)[0], sentAt: daysFromNow(-1), expiresAt: daysFromNow(6) },
  { id: "i-03", email: at(f, "minseo.oh"), role: "instructor", invitedBy: f.text(staff)[0], sentAt: daysFromNow(-10), expiresAt: daysFromNow(-3) },
];

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): MembersContent<StaffMember> => ({
  entity: {
    en: { one: "member", other: "members" },
    ko: { noun: "구성원", counter: "명" },
    place: f.text({ en: "Maple Hill Academy", ko: "단풍언덕 수학학원" }),
  },
  text: {
    title: f.text({ en: "Members", ko: "구성원" }),
    searchPlaceholder: f.text({ en: "Name, email or subject", ko: "이름, 이메일, 담당 과목 검색" }),
    onlyYou: {
      title: f.text({ en: "It's just you so far", ko: "아직 나 혼자예요" }),
      description: f.text({
        en: "Invite your instructors and front desk so they can see the class schedule, record attendance and answer parents.",
        ko: "강사와 상담 데스크를 초대하면 시간표를 보고, 출결을 입력하고, 학부모 문의에 답할 수 있어요.",
      }),
      action: f.text({ en: "Invite instructors", ko: "강사 초대하기" }),
    },
  },
  roles: [
    {
      value: "director",
      label: f.text({ en: "Director", ko: "원장" }),
      description: f.text({
        en: "Runs the academy: everything instructors and the front desk can do, plus tuition refunds, members and billing.",
        ko: "학원을 운영해요. 강사와 상담 데스크가 하는 일 전부에 더해 수강료 환불, 구성원, 결제를 관리해요.",
      }),
    },
    {
      value: "instructor",
      label: f.text({ en: "Instructor", ko: "강사" }),
      description: f.text({
        en: "Teaches classes: edits their class schedule, records attendance and grades, and messages parents.",
        ko: "수업을 맡아요. 자기 수업의 시간표를 고치고, 출결과 성적을 입력하고, 학부모에게 연락해요.",
      }),
    },
    {
      value: "front-desk",
      label: f.text({ en: "Front desk", ko: "상담 데스크" }),
      description: f.text({
        en: "Enrolls students and takes tuition; sees every class schedule but can't change it.",
        ko: "수강 등록과 수강료 수납을 맡아요. 모든 시간표를 볼 수 있지만 고칠 수는 없어요.",
      }),
    },
  ],
  guard: { role: "director" },
  can: { invite: true, changeRole: true, remove: true },
  you: "m-01",
  fields: [
    { key: "subjects", header: f.text({ en: "Teaches", ko: "담당 과목" }), kind: "text", searchable: true },
    { key: "lastActiveAt", header: f.text({ en: "Last active", ko: "마지막 활동" }), kind: "since" },
  ],
  permissions: [
    { id: "schedule-view", label: f.text({ en: "See the class schedule", ko: "시간표 보기" }), roles: ["director", "instructor", "front-desk"] },
    { id: "schedule-edit", label: f.text({ en: "Change the class schedule", ko: "시간표 고치기" }), roles: ["director", "instructor"] },
    { id: "attendance", label: f.text({ en: "Record attendance and grades", ko: "출결·성적 입력" }), roles: ["director", "instructor"] },
    { id: "tuition", label: f.text({ en: "Take tuition", ko: "수강료 수납" }), roles: ["director", "front-desk"] },
    { id: "refunds", label: f.text({ en: "Refund tuition", ko: "수강료 환불" }), roles: ["director"] },
    { id: "parents", label: f.text({ en: "Message parents", ko: "학부모에게 연락" }), roles: ["director", "instructor", "front-desk"] },
    { id: "members", label: f.text({ en: "Invite people and change roles", ko: "구성원 초대·역할 변경" }), roles: ["director"] },
  ],
  invite: { defaultRole: "instructor", expiresInDays: 7 },
  seats: { limit: 12 },
  // A Korean academy keeps its staff's mobile numbers on file. Only the masked form is loaded with the page; the
  // full number comes from `revealContact`, once the server allowed it. English has none.
  contacts: f.text({
    en: [],
    ko: [
      { member: "m-01", masked: "010-****-7730" },
      { member: "m-02", masked: "010-****-0918" },
      { member: "m-03", masked: "010-****-4426" },
      { member: "m-04", masked: "010-****-8102" },
      { member: "m-05", masked: "010-****-6637" },
      { member: "m-06", masked: "010-****-2290" },
      { member: "m-08", masked: "010-****-5583" },
    ],
  }),
  members: membersIn(f),
  invites: invitesIn(f),
});

/*
 * Values the stories use beyond the example's rows. The flows read them from here, so a content.ts rewritten
 * for another domain gives its own.
 */

export const samplesIn = (f: Format) => ({
  /** Addresses of people not yet here, to invite. */
  newcomers: [at(f, "taeyang.ko"), at(f, "sora.nam"), at(f, "eunji.seo")],
  /** What a person types by mistake: an address with no domain ending, and a name with no address. */
  invalidEmails: `${at(f, "sora.nam").replace(/\.example$/, "")}, ${f.text({ en: "Taeyang Ko", ko: "고태양" })}`,
  /** The worst real members: a name and an email of extreme length, a long subject, no activity yet. */
  longest: [
    {
      id: "m-31",
      name: f.text({ en: "Maximilian Alexander Wolfeschlegelsteinhausen", ko: "남궁하늘별빛가람누리" }),
      email: at(f, "maximilian.alexander.wolfeschlegelsteinhausen.weekend-intensive"),
      role: "instructor",
      subjects: f.text({
        en: "AP Calculus BC, AP Statistics and SAT Math (weekend intensive, Gangnam branch)",
        ko: "고등 수학(미적분·확률과 통계)·수능 대비 주말 집중반(강남 분원) 및 경시대회 심화반",
      }),
    },
    {
      id: "m-32",
      name: f.text({ en: "Seo-yeon Park-Montgomery", ko: "황보서연" }),
      email: at(f, "sy.pm"),
      role: "front-desk",
      lastActiveAt: minutesAgo(3 * 60),
    },
  ] satisfies StaffMember[],
  /** A search that matches no one. */
  noMatch: f.text({ en: "Lucas Bae", ko: "배하람" }),
});

const firstNames = {
  en: ["Ara", "Bomin", "Chaewon", "Daeho", "Eunbi", "Gayoung", "Haneul", "Inho"],
  ko: ["아라", "보민", "채원", "대호", "은비", "가영", "하늘", "인호"],
};
const lastNames = { en: ["Song", "Lim", "Oh", "Seo"], ko: ["송", "임", "오", "서"] };
/** The same names in Latin letters, for the addresses. */
const romanized = { first: ["ara", "bomin", "chaewon", "daeho", "eunbi", "gayoung", "haneul", "inho"], last: ["song", "lim", "oh", "seo"] };

/** A big academy: 32 people, enough for search, the role filter and four pages. */
export const manyMembersIn = (f: Format): StaffMember[] => [
  ...membersIn(f),
  ...Array.from({ length: 24 }, (_, i): StaffMember => {
    const a = i % romanized.first.length;
    const b = Math.floor(i / romanized.first.length) % romanized.last.length;
    const [first, last] = [f.text(firstNames)[a], f.text(lastNames)[b]];
    const subject = Object.values(f.text(subjects))[i % 5];
    return {
      id: `m-${String(i + 9).padStart(2, "0")}`,
      name: f.text({ en: `${first} ${last}`, ko: `${last}${first}` }),
      email: at(f, `${romanized.first[a]}.${romanized.last[b]}`),
      role: i % 4 === 3 ? "front-desk" : "instructor",
      lastActiveAt: minutesAgo((i + 1) * 97),
      subjects: i % 4 === 3 ? undefined : subject,
    };
  }),
];
