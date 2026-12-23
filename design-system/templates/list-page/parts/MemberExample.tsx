import type { Format } from "@/lib/format";
import type { ListContent } from "./types";

// Only non-sensitive IDs and masked names reach the browser, including the search index.
const membersIn = (f: Format) => [
  { id: "M-01", name: f.text({ en: "O***", ko: "김*늘" }), grade: "VIP" },
  { id: "M-02", name: f.text({ en: "N***", ko: "이*준" }), grade: "VIP" },
  { id: "M-03", name: f.text({ en: "E***", ko: "박*원" }), grade: "Gold" },
];
const orders = [
  { member: "M-01", amount: 300_000 }, { member: "M-02", amount: 269_600 },
  { member: "M-01", amount: 31_200 }, { member: "M-03", amount: 91_000 },
  { member: null, amount: 15_000 },
];
const rowsIn = (f: Format) => membersIn(f).map(member => ({
  ...member,
  total: orders.reduce((sum, order) => order.member === member.id ? sum + order.amount : sum, 0),
}));
type Member = ReturnType<typeof rowsIn>[number];
const entity = { en: { one: "member", other: "members" }, ko: { noun: "회원", counter: "명" } };
const grade = (f: Format) => f.text({ en: "Grade", ko: "등급" });

export const memberExampleIn = (f: Format) => ({
  amount: (member: Member) => member.total,
  filterLabels: { label: grade(f), allLabel: f.text({ en: "All grades", ko: "모든 등급" }) },
  summary: (matched: Member[]) => {
    const total = matched.reduce((sum, row) => sum + row.total, 0);
    return `${f.count(matched.length, entity)} · ${f.text({ en: "Total", ko: "합계" })} ${f.money(total)}`;
  },
  content: {
    entity, rows: rowsIn(f), rowId: row => row.id,
    text: {
      title: f.text({ en: "Members", ko: "회원 목록" }),
      searchPlaceholder: f.text({ en: "Member ID", ko: "회원 번호" }),
      firstUse: {
        title: f.text({ en: "No members yet", ko: "아직 회원이 없어요" }),
        description: f.text({ en: "New members appear here when they join.", ko: "가입한 회원은 여기에 표시돼요." }),
      },
    },
    fields: [
      { key: "id", kind: "id", header: f.text({ en: "Member ID", ko: "회원 번호" }), searchable: true, sortable: true },
      { key: "name", kind: "text", header: f.text({ en: "Name", ko: "이름" }) },
      { key: "grade", kind: "status", header: grade(f) },
      { key: "total", kind: "money", header: f.text({ en: "Purchases", ko: "구매액" }), sortable: true, sortFirst: "desc" },
    ],
    statuses: [
      { value: "VIP", label: "VIP", tone: "info" },
      { value: "Gold", label: f.text({ en: "Gold", ko: "골드" }), tone: "neutral" },
    ],
  } satisfies ListContent<Member>,
});
