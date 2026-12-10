import { sample } from "@/lib/sample";

export type CustomerGrade = "vip" | "regular" | "new";

export interface Customer {
  id: string;
  name: string;
  grade: CustomerGrade;
  /** Orders placed in the last twelve months. */
  orders: number;
}

const names = sample({
  en: ["Olivia Park", "Noah Kim", "Emma Lee", "Liam Choi", "Ava Jung", "Ethan Kang"],
  ko: ["김하늘", "이도윤", "박서연", "최지호", "정유나", "강민준"],
});
const grades: CustomerGrade[] = ["vip", "regular", "new", "regular", "vip", "new"];

export const customers: Customer[] = names.map((name, i) => ({ id: `CUS-${String(i + 1).padStart(4, "0")}`, name, grade: grades[i], orders: [42, 7, 1, 12, 88, 2][i] }));

export const GRADE: Record<CustomerGrade, { label: string; tone: "primary" | "neutral" | "info" }> = {
  vip: { label: sample({ en: "VIP", ko: "VIP" }), tone: "primary" },
  regular: { label: sample({ en: "Regular", ko: "일반" }), tone: "neutral" },
  new: { label: sample({ en: "New", ko: "신규" }), tone: "info" },
};
