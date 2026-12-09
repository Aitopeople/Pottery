import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { VStack } from "@/components/ui/stack";
import { formatCount } from "@/lib/format";
import { sample } from "@/lib/sample";
import { BulkActions } from "./parts/BulkActions";
import { ListEmpty } from "./parts/ListEmpty";
import { ListError } from "./parts/ListError";
import { ListLoading } from "./parts/ListLoading";
import { ALL, ListToolbar } from "./parts/ListToolbar";
import { ORDER_STATUSES, orderColumns, orderStatus, type Order } from "./parts/OrderColumns";
import { RecordTable } from "./parts/RecordTable";

export interface ListPageProps {
  /** Every record the list can show. The page searches, filters and pages them; a server can do it instead. */
  orders?: Order[];
  /** `loading` before the first answer, `error` when it failed. Passed in, so each state can be shown alone. */
  status?: "ready" | "loading" | "error";
  /** Load again after an error. */
  onRetry?: () => void;
  /** The search to start with, such as one restored from the address bar. */
  defaultQuery?: string;
  /** Rows per page. */
  pageSize?: number;
}

/**
 * List page: which records there are, and what can be done with them. The frame is PageShell's; the
 * sections below follow template.md: toolbar in the filters row, then one of loading, error, empty or the
 * table, then pagination.
 */
export function ListPage({ orders = [], status = "ready", onRetry = () => {}, defaultQuery = "", pageSize = 8 }: ListPageProps) {
  const [query, setQuery] = useState(defaultQuery);
  const [filter, setFilter] = useState(ALL);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) => (filter === ALL || o.status === filter) && (!q || [o.id, o.customer, o.company ?? ""].some((text) => text.toLowerCase().includes(q))),
    );
  }, [orders, query, filter]);
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const rows = matches.slice((page - 1) * pageSize, page * pageSize);
  const columns = orderColumns();

  const firstUse = status === "ready" && orders.length === 0;
  const narrowed = query.trim() !== "" || filter !== ALL;
  const ordersWord = { en: { one: "order", other: "orders" }, ko: { noun: "주문", counter: "건" } };
  const invoiceWord = { en: { one: "invoice", other: "invoices" }, ko: { noun: "송장", counter: "건" } };

  const search = (next: string) => {
    setQuery(next);
    setPage(1);
  };
  const narrow = (next: string) => {
    setFilter(next);
    setPage(1);
  };

  return (
    <PageShell
      title={sample({ en: "Orders", ko: "주문" })}
      // While loading, a blank line holds the count's place so the toolbar does not move when it arrives.
      description={status === "loading" ? " " : status === "ready" && !firstUse ? formatCount(orders.length, ordersWord) : undefined}
      actions={<Button>{sample({ en: "New order", ko: "주문 등록" })}</Button>}
      filters={
        firstUse ? undefined : (
          <ListToolbar
            query={query}
            onQueryChange={search}
            searchPlaceholder={sample({ en: "Order number, customer or company", ko: "주문번호, 고객, 회사 검색" })}
            searchLabel={sample({ en: "Search orders", ko: "주문 검색" })}
            filter={{
              label: sample({ en: "Order status", ko: "주문 상태" }),
              allLabel: sample({ en: "All statuses", ko: "모든 상태" }),
              options: ORDER_STATUSES.map((s) => ({ value: s, label: orderStatus(s).label })),
              value: filter,
              onChange: narrow,
            }}
          />
        )
      }
    >
      {status === "loading" ? (
        <ListLoading
          label={sample({ en: "Orders", ko: "주문 목록" })}
          status={sample({ en: "Loading orders", ko: "주문을 불러오고 있어요" })}
          columns={columns.map((c) => ({ key: c.key, header: c.header, align: c.align, control: c.key === "actions" }))}
          rows={pageSize}
          selectable
        />
      ) : status === "error" ? (
        <ListError
          title={sample({ en: "Couldn't load orders", ko: "주문을 불러오지 못했어요" })}
          description={sample({
            en: "The connection to the server was lost. Check your network and try again.",
            ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요.",
          })}
          onRetry={onRetry}
        />
      ) : firstUse ? (
        <ListEmpty
          kind="first-use"
          title={sample({ en: "No orders yet", ko: "아직 들어온 주문이 없어요" })}
          description={sample({
            en: "Orders from your store show up here as they come in. You can also enter a phone order yourself.",
            ko: "스토어에 주문이 들어오면 여기에 보여요. 전화로 받은 주문은 직접 등록할 수 있어요.",
          })}
          action={<Button variant="secondary">{sample({ en: "Enter a phone order", ko: "전화 주문 등록" })}</Button>}
        />
      ) : matches.length === 0 ? (
        <ListEmpty
          kind="no-results"
          query={query}
          filtered={filter !== ALL}
          onClear={() => {
            search("");
            narrow(ALL);
          }}
        />
      ) : (
        <VStack gap="md">
          {selected.length > 0 && (
            <BulkActions summary={formatCount(selected.length, { en: { one: "order selected", other: "orders selected" }, ko: { noun: "선택한 주문", counter: "건" } })}>
              <Button variant="secondary" size="sm">
                {sample({ en: `Print ${formatCount(selected.length, invoiceWord)}`, ko: `${formatCount(selected.length, invoiceWord)} 출력` })}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
                {sample({ en: "Clear selection", ko: "선택 해제" })}
              </Button>
            </BulkActions>
          )}
          <RecordTable label={sample({ en: "Orders", ko: "주문 목록" })} columns={columns} rows={rows} getRowId={(o) => o.id} selected={selected} onSelectedChange={setSelected} />
          {pageCount > 1 && (
            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
              labels={sample({ en: undefined, ko: { navigation: "주문 목록 페이지", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" } })}
            />
          )}
        </VStack>
      )}
      {status === "ready" && !firstUse && (
        <span role="status" className="sr-only">
          {narrowed ? formatCount(matches.length, ordersWord) : ""}
        </span>
      )}
    </PageShell>
  );
}
