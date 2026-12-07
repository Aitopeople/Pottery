export type OrderStatus = "paid" | "shipping" | "delayed" | "canceled";

export interface Order {
  id: string;
  orderedAt: string;
  customer: string;
  status: OrderStatus;
  total: number;
}

const customers = ["김하늘", "이도윤", "박서연", "최지호", "정유나", "강민준", "조수아", "윤지우", "장하린", "임태윤"];
const statuses: OrderStatus[] = ["paid", "shipping", "paid", "delayed", "shipping", "canceled", "paid"];

export const orders: Order[] = Array.from({ length: 23 }, (_, i) => ({
  id: `ORD-1207-${String(i + 1).padStart(4, "0")}`,
  orderedAt: `12.07 ${String(9 + Math.floor(i / 3)).padStart(2, "0")}:${String((i * 17) % 60).padStart(2, "0")}`,
  customer: customers[i % customers.length],
  status: statuses[i % statuses.length],
  total: 9900 + ((i * 37_300) % 180_000),
}));
