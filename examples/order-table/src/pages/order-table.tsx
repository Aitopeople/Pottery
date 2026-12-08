import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { HStack, VStack } from "@/components/ui/stack";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { sample } from "@/lib/sample";
import { orders, type Order, type OrderStatus } from "./orders";

const STATUS: Record<OrderStatus, { label: string; tone: "success" | "info" | "warning" | "danger" }> = {
  paid: { label: sample({ en: "Paid", ko: "결제 완료" }), tone: "success" },
  shipping: { label: sample({ en: "Shipping", ko: "배송 중" }), tone: "info" },
  delayed: { label: sample({ en: "Delayed", ko: "지연" }), tone: "warning" },
  canceled: { label: sample({ en: "Canceled", ko: "취소" }), tone: "danger" },
};

const PAGE_SIZE = 8;
const won = (n: number) => sample({ en: `₩${n.toLocaleString("en-US")}`, ko: `${n.toLocaleString("ko-KR")}원` });

const columns: DataTableColumn<Order>[] = [
  { key: "id", header: sample({ en: "Order", ko: "주문번호" }), cell: (o) => <span className="font-mono">{o.id}</span> },
  { key: "orderedAt", header: sample({ en: "Ordered", ko: "주문일시" }), cell: (o) => o.orderedAt },
  { key: "customer", header: sample({ en: "Customer", ko: "고객" }), cell: (o) => o.customer },
  { key: "status", header: sample({ en: "Status", ko: "상태" }), cell: (o) => <Badge tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Badge> },
  { key: "total", header: sample({ en: "Total", ko: "결제 금액" }), align: "right", cell: (o) => won(o.total) },
  {
    key: "actions",
    header: <span className="sr-only">{sample({ en: "Actions", ko: "작업" })}</span>,
    cell: (o) => (
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={sample({ en: `Actions for ${o.id}`, ko: `${o.id} 작업` })} />}>⋯</DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>{sample({ en: "Print invoice", ko: "송장 출력" })}</DropdownMenuItem>
          <DropdownMenuItem>{sample({ en: "Change shipping status", ko: "배송 상태 변경" })}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="danger">{sample({ en: "Cancel order", ko: "주문 취소" })}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
];

export function OrderTablePage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = useMemo(
    () => orders.filter((o) => (!status || o.status === status) && (!query || o.id.includes(query) || o.customer.includes(query))),
    [query, status],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selectedTotal = orders.filter((o) => selected.includes(o.id)).reduce((sum, o) => sum + o.total, 0);

  return (
    <Container>
      <Section>
        <VStack gap="lg">
          <HStack justify="between" wrap gap="sm">
            <VStack gap="3xs">
              <h1 className="text-heading-md font-semibold">{sample({ en: "Orders", ko: "주문 운영" })}</h1>
              <p className="text-body-sm text-fg-subtle">{sample({ en: `${orders.length} orders today`, ko: `오늘 들어온 주문 ${orders.length}건` })}</p>
            </VStack>
            <HStack gap="xs">
              <Button variant="secondary" disabled={selected.length === 0}>
                {sample({ en: "Print invoices", ko: "송장 일괄 출력" })}
              </Button>
              <Button>{sample({ en: "New order", ko: "주문 등록" })}</Button>
            </HStack>
          </HStack>

          <HStack gap="sm" wrap>
            <Input
              className="max-w-[20rem]"
              placeholder={sample({ en: "Search order or customer", ko: "주문번호·고객 검색" })}
              aria-label={sample({ en: "Search orders", ko: "주문 검색" })}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
            <Select
              aria-label={sample({ en: "Order status", ko: "주문 상태" })}
              placeholder={sample({ en: "All statuses", ko: "전체 상태" })}
              options={Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))}
              value={status}
              onValueChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            />
          </HStack>

          <DataTable
            aria-label={sample({ en: "Orders", ko: "주문 목록" })}
            labels={sample({ en: undefined, ko: { selectAll: "전체 선택", selectRow: (id: string) => `${id} 선택` } })}
            columns={columns}
            rows={rows}
            getRowId={(o) => o.id}
            selectable
            selected={selected}
            onSelectedChange={setSelected}
            empty={sample({ en: "No orders match these filters", ko: "조건에 맞는 주문이 없습니다" })}
          />

          <Table aria-label={sample({ en: "Selection total", ko: "선택 합계" })}>
            <TableBody>
              <TableRow>
                <TableCell className="p-[16px]">
                  <span className="text-fg-subtle">{sample({ en: `${selected.length} selected`, ko: `선택한 주문 ${selected.length}건` })}</span>
                </TableCell>
                <TableCell align="right">
                  <span className="font-semibold tabular-nums">{won(selectedTotal)}</span>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>

          <HStack justify="end">
            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
              labels={sample({ en: undefined, ko: { navigation: "페이지 이동", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" } })}
            />
          </HStack>
        </VStack>
      </Section>
    </Container>
  );
}
