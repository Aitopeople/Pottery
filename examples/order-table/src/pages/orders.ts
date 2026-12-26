import { formatLocale } from "@/lib/format";
import { sample } from "@/lib/sample";

// The product follows the document language. Keep the preview's pseudo-localization for stress tests.
export const orderText = <T>(text: { en: T; ko: T }): T => formatLocale() === "ko" ? text.ko : sample(text);

export type OrderStatus = "paid" | "shipping" | "delayed" | "canceled";

export interface Order {
  id: string;
  orderedAt: string;
  customer: string;
  status: OrderStatus;
  total: number;
}

const customers = orderText({
  en: ["Olivia Park", "Noah Kim", "Emma Lee", "Liam Choi", "Ava Jung", "Ethan Kang", "Mia Cho", "Lucas Yoon", "Chloe Jang", "Owen Lim"],
  ko: ["김하늘", "이도윤", "박서연", "최지호", "정유나", "강민준", "조수아", "윤지우", "장하린", "임태윤"],
});
const statuses: OrderStatus[] = ["paid", "shipping", "paid", "delayed", "shipping", "canceled", "paid"];
const day = orderText({ en: "Dec 7", ko: "12.07" });

export const orders: Order[] = Array.from({ length: 23 }, (_, i) => ({
  id: `ORD-1207-${String(i + 1).padStart(4, "0")}`,
  orderedAt: `${day} ${String(9 + Math.floor(i / 3)).padStart(2, "0")}:${String((i * 17) % 60).padStart(2, "0")}`,
  customer: customers[i % customers.length],
  status: statuses[i % statuses.length],
  total: 9900 + ((i * 37_300) % 180_000),
}));
