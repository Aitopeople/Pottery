import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Stack } from "@/components/ui/stack";
import { formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import { useTableQuery } from "@/lib/table-query";
import { displayAmount, GroupedRecords, useGroupVisibility, type Amount } from "./GroupedRecords";
import { ListDetail } from "./ListDetail";
import { ListEmpty } from "./ListEmpty";
import { ALL, ListToolbar } from "./ListToolbar";
import { sampleQuery } from "./sampleQuery";

type Bill = { id: string; status: "pending" | "overdue" | "paid"; amount: Amount };
const bills: Bill[] = [
  { id: "INV-001", status: "pending", amount: 12_000 },
  { id: "INV-002", status: "overdue", amount: 8_000 },
  { id: "INV-003", status: "overdue", amount: 5_000 },
  { id: "INV-004", status: "paid", amount: 7_000 },
];

function label(key: string) {
  if (key === "pending") return sample({ en: "Pending", ko: "결제 대기" });
  if (key === "overdue") return sample({ en: "Overdue", ko: "연체" });
  return sample({ en: "Paid", ko: "결제 완료" });
}

async function load(id: string) {
  const row = bills.find(bill => bill.id === id);
  if (!row) return "missing" as const;
  return { content: <p>{label(row.status)} · {displayAmount(row.amount, formatMoney)}</p> };
}

export function InvoiceGroups() {
  const visibility = useGroupVisibility();
  const q = useTableQuery<{ q: string; payment: string }>(
    { page: 1, pageSize: 2, sort: { key: "amount", direction: "desc" }, tab: null, filters: { q: "", payment: ALL } },
    { sync: "url", allowed: { pageSizes: [2], sortKeys: ["amount"] } },
  );
  const { q: search = "", payment } = q.state.filters;
  const options = [
    { value: "unpaid", label: sample({ en: "Unpaid", ko: "미결제" }) },
    ...["pending", "overdue", "paid"].map(value => ({ value, label: label(value) })),
  ];
  const filter = options.some(option => option.value === payment) ? payment : ALL;
  const matched = bills.filter(row => row.id.toLowerCase().includes(search.trim().toLowerCase()) &&
    (filter === ALL || (filter === "unpaid" ? row.status !== "paid" : row.status === filter)));
  const pages = Math.max(1, Math.ceil(matched.length / q.state.pageSize));
  const page = Math.min(pages, q.state.page);
  const { setPage } = q;
  useEffect(() => { if (page !== q.state.page) setPage(page); }, [page, q.state.page, setPage]);
  const { rows } = sampleQuery(matched, { ...q.state, page, sort: q.state.sort ?? { key: "amount", direction: "desc" } });
  const asc = q.state.sort?.direction === "asc";
  const filters = (
    <>
      <ListToolbar query={search} searchLabel={sample({ en: "Search invoices", ko: "인보이스 검색" })}
        searchPlaceholder={sample({ en: "Invoice number", ko: "인보이스 번호" })}
        onQueryChange={value => q.setFilters({ payment: filter, q: value })}
        filter={{
          label: sample({ en: "Payment status", ko: "결제 상태" }),
          allLabel: sample({ en: "All statuses", ko: "모든 상태" }), options, value: filter,
          onChange: value => q.setFilters({ q: search, payment: value }),
        }} />
      <Button variant="secondary"
        aria-label={asc ? sample({ en: "Amount ascending", ko: "금액 오름차순" }) : sample({ en: "Amount descending", ko: "금액 내림차순" })}
        onClick={() => q.setSort({ key: "amount", direction: asc ? "desc" : "asc" })}>
        {asc ? sample({ en: "Amount ↑", ko: "금액 ↑" }) : sample({ en: "Amount ↓", ko: "금액 ↓" })}
      </Button>
    </>
  );
  return (
    <ListDetail title={sample({ en: "Invoices by status", ko: "결제 상태별 인보이스" })}
      filters={filters} ids={rows.filter(row => visibility.visible(row.status)).map(row => row.id)} load={load}>
      {(trigger, active) => (
        <Stack>
          <GroupedRecords visibility={visibility} matched={matched} page={rows} group={row => row.status} value={row => row.amount}
            format={formatMoney} label={label} locked={!!active}>
            {row => (
              <Stack direction="row" wrap align="center" justify="between" gap="xs">
                {trigger(row.id)}
                <span>{displayAmount(row.amount, formatMoney)}</span>
              </Stack>
            )}
          </GroupedRecords>
          {!active && !matched.length && (
            <ListEmpty kind="no-results" query={search} filtered onClear={() => q.setFilters({ q: "", payment: ALL })} />
          )}
          {!active && pages > 1 && <Pagination page={page} pageCount={pages} onPageChange={setPage}
            labels={sample({ en: undefined, ko: { navigation: "목록 페이지", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" } })} />}
        </Stack>
      )}
    </ListDetail>
  );
}
