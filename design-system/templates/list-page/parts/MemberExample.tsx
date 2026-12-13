import { formatCount, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import type { ListContent } from "./types";

// Only non-sensitive IDs and masked names reach the browser, including the search index.
const members = [
  { id: "M-01", name: sample({ en: "O***", ko: "김*늘" }), grade: "VIP" },
  { id: "M-02", name: sample({ en: "N***", ko: "이*준" }), grade: "VIP" },
  { id: "M-03", name: sample({ en: "E***", ko: "박*원" }), grade: "Gold" },
];
const orders = [
  { member: "M-01", amount: 300_000 }, { member: "M-02", amount: 269_600 },
  { member: "M-01", amount: 31_200 }, { member: "M-03", amount: 91_000 },
  { member: null, amount: 15_000 },
];
const rows = members.map(member => ({
  ...member,
  total: orders.reduce((sum, order) => order.member === member.id ? sum + order.amount : sum, 0),
}));
type Member = typeof rows[number];
const entity = { en: { one: "member", other: "members" }, ko: { noun: "회원", counter: "명" } };
const grade = sample({ en: "Grade", ko: "등급" });

export const memberExample = {
  amount: (member: Member) => member.total,
  filterLabels: { label: grade, allLabel: sample({ en: "All grades", ko: "모든 등급" }) },
  summary: (matched: Member[]) => {
    const total = matched.reduce((sum, row) => sum + row.total, 0);
    return `${formatCount(matched.length, entity)} · ${sample({ en: "Total", ko: "합계" })} ${formatMoney(total)}`;
  },
  content: {
    entity, rows, rowId: row => row.id,
    text: {
      title: sample({ en: "Members", ko: "회원 목록" }),
      searchPlaceholder: sample({ en: "Member ID", ko: "회원 번호" }),
      firstUse: {
        title: sample({ en: "No members yet", ko: "아직 회원이 없어요" }),
        description: sample({ en: "New members appear here when they join.", ko: "가입한 회원은 여기에 표시돼요." }),
      },
    },
    fields: [
      { key: "id", kind: "id", header: sample({ en: "Member ID", ko: "회원 번호" }), searchable: true, sortable: true },
      { key: "name", kind: "text", header: sample({ en: "Name", ko: "이름" }) },
      { key: "grade", kind: "status", header: grade },
      { key: "total", kind: "money", header: sample({ en: "Purchases", ko: "구매액" }), sortable: true, sortFirst: "desc" },
    ],
    statuses: [
      { value: "VIP", label: "VIP", tone: "info" },
      { value: "Gold", label: sample({ en: "Gold", ko: "골드" }), tone: "neutral" },
    ],
  } satisfies ListContent<Member>,
};
