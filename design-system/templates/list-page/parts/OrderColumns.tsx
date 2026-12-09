import { Badge } from "@/components/ui/badge";
import type { DataTableColumn } from "@/components/ui/data-table";
import { VStack } from "@/components/ui/stack";
import { formatDateTime, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import { RowActions } from "./RowActions";

/*
 * Example: the record this page was written for. Replace the type, the statuses and the columns with your
 * own records; keep the rules the columns follow (below).
 */

export type OrderStatus = "paid" | "shipping" | "delayed" | "canceled";

export interface Order {
  id: string;
  orderedAt: Date;
  customer: string;
  /** Missing for a person ordering for themselves. */
  company?: string;
  status: OrderStatus;
  /** In won. */
  total: number;
}

export const ORDER_STATUSES: OrderStatus[] = ["paid", "shipping", "delayed", "canceled"];

/** A status in words and a tone, never colour alone. */
export function orderStatus(status: OrderStatus): { label: string; tone: "success" | "info" | "warning" | "danger" } {
  switch (status) {
    case "paid":
      return { label: sample({ en: "Paid", ko: "결제 완료" }), tone: "success" };
    case "shipping":
      return { label: sample({ en: "Shipping", ko: "배송 중" }), tone: "info" };
    case "delayed":
      return { label: sample({ en: "Delayed", ko: "배송 지연" }), tone: "warning" };
    case "canceled":
      return { label: sample({ en: "Canceled", ko: "주문 취소" }), tone: "danger" };
  }
}

/**
 * The columns, in the order people scan a row: what it is, when, who, its state, how much, then what to do.
 * - The identifying column comes first, and the row's action button names it.
 * - Text that can be long wraps, Korean keeping its words whole, instead of being cut off: a `title`
 *   tooltip cannot be read by keyboard, touch or screen reader. A word longer than the column widens the
 *   table, which then scrolls sideways in its own container.
 * - Money and counts are right-aligned and formatted with `@/lib/format`.
 * - The actions column is the last one, with a header only screen readers hear.
 */
export function orderColumns(): DataTableColumn<Order>[] {
  return [
    { key: "id", header: sample({ en: "Order", ko: "주문번호" }), cell: (o) => <span className="font-mono whitespace-nowrap">{o.id}</span> },
    { key: "orderedAt", header: sample({ en: "Ordered", ko: "주문 일시" }), cell: (o) => <span className="whitespace-nowrap">{formatDateTime(o.orderedAt)}</span> },
    {
      key: "customer",
      header: sample({ en: "Customer", ko: "고객" }),
      cell: (o) => (
        <VStack gap="3xs">
          <span className="break-keep wrap-break-word">{o.customer}</span>
          {o.company && <span className="break-keep wrap-break-word text-fg-subtle">{o.company}</span>}
        </VStack>
      ),
    },
    {
      key: "status",
      header: sample({ en: "Status", ko: "상태" }),
      cell: (o) => {
        const s = orderStatus(o.status);
        return <Badge tone={s.tone}>{s.label}</Badge>;
      },
    },
    { key: "total", header: sample({ en: "Total", ko: "결제 금액" }), align: "right", cell: (o) => <span className="whitespace-nowrap tabular-nums">{formatMoney(o.total)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">{sample({ en: "Actions", ko: "작업" })}</span>,
      align: "right",
      cell: (o) => (
        <RowActions
          label={sample({ en: `Actions for ${o.id}`, ko: `${o.id} 작업` })}
          actions={[
            { label: sample({ en: "View order", ko: "주문 상세 보기" }) },
            { label: sample({ en: "Print invoice", ko: "송장 출력" }) },
            { label: sample({ en: "Change shipping status", ko: "배송 상태 변경" }) },
            { label: sample({ en: "Cancel order", ko: "주문 취소" }), danger: true },
          ]}
        />
      ),
    },
  ];
}
