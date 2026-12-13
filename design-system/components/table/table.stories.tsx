import * as React from "react";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";

const orders = [
  {
    id: "ORD-0012",
    customer: sample({ en: "Olivia Park", ko: "김하늘" }),
    items: [
      { name: sample({ en: "Notebook", ko: "노트" }), amount: 18000 },
      { name: sample({ en: "Pen set", ko: "펜 세트" }), amount: 30000 },
    ],
  },
  {
    id: "ORD-0013",
    customer: sample({ en: "Noah Kim", ko: "이도윤" }),
    items: [{ name: sample({ en: "Desk lamp", ko: "책상 조명" }), amount: 125500 }],
  },
  {
    id: "ORD-0014",
    customer: sample({ en: "Emma Lee", ko: "박서연" }),
    items: [{ name: sample({ en: "Bookmark", ko: "책갈피" }), amount: 9900 }],
  },
].map((order) => ({ ...order, total: order.items.reduce((sum, item) => sum + item.amount, 0) }));

export default {
  title: "Data Display/Table",
  component: Table,
};

export const Default = {
  render: () => (
    <Table>
      <TableCaption>{sample({ en: "3 recent orders", ko: "최근 주문 3건" })}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>{sample({ en: "Order", ko: "주문번호" })}</TableHead>
          <TableHead>{sample({ en: "Customer", ko: "고객" })}</TableHead>
          <TableHead align="right">{sample({ en: "Total", ko: "결제 금액" })}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((o, i) => (
          <TableRow key={o.id} selected={i === 1}>
            <TableCell>{o.id}</TableCell>
            <TableCell>{o.customer}</TableCell>
            <TableCell align="right">{formatMoney(o.total)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

const wideColumns = [
  sample({ en: "Order", ko: "주문번호" }),
  sample({ en: "Customer", ko: "고객" }),
  sample({ en: "Ordered", ko: "주문일시" }),
  sample({ en: "Shipping address", ko: "배송지" }),
  sample({ en: "Status", ko: "상태" }),
  sample({ en: "Total", ko: "결제 금액" }),
];

/** Wider than its container: the container scrolls sideways and takes focus, named by the caption. */
export const Scrollable = {
  render: () => (
    <div className="max-w-[20rem]">
      <Table className="min-w-[40rem]">
        <TableCaption>{sample({ en: "Orders with shipping details", ko: "배송 정보가 있는 주문" })}</TableCaption>
        <TableHeader>
          <TableRow>
            {wideColumns.map((c) => (
              <TableHead key={c}>{c}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((o) => (
            <TableRow key={o.id}>
              <TableCell>{o.id}</TableCell>
              <TableCell>{o.customer}</TableCell>
              <TableCell>{sample({ en: "Dec 7, 09:00", ko: "12월 7일 09:00" })}</TableCell>
              <TableCell>{sample({ en: "12 Teheran-ro, Gangnam-gu, Seoul", ko: "서울 강남구 테헤란로 12" })}</TableCell>
              <TableCell>{sample({ en: "Paid", ko: "결제 완료" })}</TableCell>
              <TableCell align="right">{formatMoney(o.total)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ),
};

const action = "min-h-control-sm rounded-sm font-medium whitespace-normal text-primary-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const checkbox = "size-(--spacing-md) shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const hideItems = sample({ en: "Hide items", ko: "품목 접기" });

// Key this pair by order ID. Sorting moves both rows together. Filtering an order out drops its local state.
function OrderRows({ order, initiallyOpen }: { order: (typeof orders)[number]; initiallyOpen: boolean }) {
  const [expanded, setExpanded] = React.useState(initiallyOpen);
  const [selected, setSelected] = React.useState(false);
  const detailId = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const toggleLabel = expanded ? hideItems : sample({ en: "Show items", ko: "품목 보기" });

  function collapse() {
    trigger.current?.focus();
    setExpanded(false);
  }

  return (
    <>
      <TableRow selected={selected}>
        <TableCell className="w-px pr-0">
          <label className="flex min-h-control-sm min-w-control-sm items-center justify-center">
            <input
              type="checkbox"
              className={checkbox}
              checked={selected}
              onChange={(event) => setSelected(event.target.checked)}
              aria-label={sample({ en: `Select ${order.id}`, ko: `${order.id} 선택` })}
            />
          </label>
        </TableCell>
        <TableHead scope="row">
          <div className="flex flex-wrap items-center gap-x-sm text-fg">
            {order.id}
            <button
              type="button"
              ref={trigger}
              className={action}
              aria-expanded={expanded}
              aria-controls={detailId}
              aria-label={`${toggleLabel} ${order.id}`}
              onClick={() => (expanded ? collapse() : setExpanded(true))}
            >
              {toggleLabel}
            </button>
          </div>
        </TableHead>
        <TableCell align="right" className="whitespace-nowrap tabular-nums">
          {formatMoney(order.total)}
        </TableCell>
      </TableRow>
      <TableRow id={detailId} hidden={!expanded} className="bg-surface-subtle">
        <TableCell colSpan={3}>
          <ul className="space-y-xs" aria-label={sample({ en: `Items in ${order.id}`, ko: `${order.id} 품목` })}>
            {order.items.map((item) => (
              <li key={item.name} className="flex flex-wrap justify-between gap-xs">
                <span>{item.name}</span>
                <span className="ml-auto whitespace-nowrap tabular-nums">{formatMoney(item.amount)}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={action}
            onClick={collapse}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                collapse();
              }
            }}
          >
            {hideItems}
          </button>
        </TableCell>
      </TableRow>
    </>
  );
}

function ExpandableOrders({ initialOrderId }: { initialOrderId?: string }) {
  const [multipleOnly, setMultipleOnly] = React.useState(false);
  const [sort, setSort] = React.useState<"none" | "ascending" | "descending">("none");
  const nextSort = sort === "none" ? "descending" : sort === "descending" ? "ascending" : "none";
  const visible = orders.filter((order) => !multipleOnly || order.items.length > 1);
  if (sort !== "none") visible.sort((a, b) => (sort === "ascending" ? a.total - b.total : b.total - a.total));

  return (
    <div className="space-y-sm">
      <label className="inline-flex min-h-control-sm items-center gap-xs text-body-sm">
        <input type="checkbox" className={checkbox} checked={multipleOnly} onChange={(event) => setMultipleOnly(event.target.checked)} />
        {sample({ en: "Multiple items only", ko: "여러 품목 주문만" })}
      </label>
      <Table>
        <TableCaption>{sample({ en: "Orders and items", ko: "주문과 품목" })}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className="pr-0">
              <span className="sr-only">{sample({ en: "Select", ko: "선택" })}</span>
            </TableHead>
            <TableHead scope="col">{sample({ en: "Order", ko: "주문번호" })}</TableHead>
            <TableHead scope="col" align="right" aria-sort={sort}>
              <button type="button" className={action} onClick={() => setSort(nextSort)}>
                {sample({ en: "Total", ko: "결제 금액" })}
                <span aria-hidden="true"> {sort === "none" ? "↕" : sort === "ascending" ? "↑" : "↓"}</span>
              </button>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((order) => (
            <OrderRows key={order.id} order={order} initiallyOpen={initialOrderId === order.id} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export const Expandable = { render: () => <ExpandableOrders /> };
export const Expanded = { render: () => <ExpandableOrders initialOrderId="ORD-0012" /> };
