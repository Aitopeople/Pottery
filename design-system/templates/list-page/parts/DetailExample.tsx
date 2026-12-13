import { useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { VStack } from "@/components/ui/stack";
import { formatDate, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import { useTableQuery } from "@/lib/table-query";
import { ListDetail } from "./ListDetail";
import { ListEmpty } from "./ListEmpty";
import { ListError } from "./ListError";
import { ALL, ListToolbar } from "./ListToolbar";
import { BulkActions } from "./BulkActions";
import { RecordTable, selectedTotal, useRecordSelection } from "./RecordTable";
import { ResponsiveRecords } from "./ResponsiveRecords";
import { sampleQuery } from "./sampleQuery";

type Kind = "invoices" | "customers";
type Filters = { q: string; status: string; from: string; due: string };
type RecordSummary = { id: string; name: string; total: number };
type Invoice = RecordSummary & { issued: string; due: string; paid: boolean };
type Customer = RecordSummary & { purchases: { date: string; amount: number }[] };
type Row = Invoice | Customer;

const asOf = "2026-12-06";
function validDay(value = "") {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return "";
  const day = new Date(value);
  return Number.isFinite(day.getTime()) && day.toISOString().startsWith(value) ? value : "";
}
const date = (value: string) => formatDate(new Date(value + "T00:00:00"));
const invoices: Invoice[] = [40_000, 60_000, 73_400, 90_000, 12_000, 99_000].map((total, i) => ({
  id: `INV-00${i + 1}`,
  name: i < 2 ? sample({ en: "Birch", ko: "버치" }) : sample({ en: "Alder", ko: "앨더" }),
  total,
  issued: `2026-11-${21 + i}`,
  due: `2026-12-0${1 + i}`,
  paid: i === 4,
}));
const customers: Customer[] = [
  { id: "CUS-001", name: "O***", purchases: [{ date: "2026-12-04", amount: 31_200 }, { date: "2026-11-29", amount: 300_000 }] },
  { id: "CUS-002", name: "N***", purchases: [{ date: "2026-12-01", amount: 269_600 }] },
].map((row) => ({ ...row, total: row.purchases.reduce((sum, purchase) => sum + purchase.amount, 0) }));

function payment({ paid, due }: Invoice) {
  if (paid) return <Badge tone="success">{sample({ en: "Paid", ko: "결제 완료" })}</Badge>;
  if (due < asOf) return <Badge tone="warning">{sample({ en: "Overdue", ko: "연체" })}</Badge>;
  return <Badge>{sample({ en: "Unpaid", ko: "미결제" })}</Badge>;
}

// Stand-ins for two authorized detail endpoints. A direct link need not be on the current list page.
function loader(records: Row[]) {
  return async (id: string) => {
    const row = records.find((record) => record.id === id);
    if (!row) return "missing" as const;
    return {
      content: (
        <VStack gap="md">
          <p>{row.name}</p>
          {"due" in row ? (
            <>
              <div>{payment(row)}</div>
              <p>{sample({ en: "Issued", ko: "발행일" })} · {date(row.issued)}</p>
              <p>{sample({ en: "Due", ko: "납기일" })} · {date(row.due)}</p>
            </>
          ) : (
            <ul className="flex flex-col gap-sm">
              {row.purchases.map(({ date: day, amount }) => (
                <li key={day} className="flex flex-wrap justify-between gap-xs">
                  <span>{date(day)}</span><span>{formatMoney(amount)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-line pt-sm font-semibold">{sample({ en: "Total", ko: "합계" })} · {formatMoney(row.total)}</p>
        </VStack>
      ),
    };
  };
}

const loadInvoice = loader(invoices);
const loadCustomer = loader(customers);

interface ExampleProps {
  kind: Kind;
  status?: "ready" | "loading" | "error";
  onRetry?: () => void;
}

/** Narrow invoices keep the comparison fields visible, with dates and customer on demand. */
export function DetailExample({ kind, status: result = "ready", onRetry = () => {} }: ExampleProps) {
  const billing = kind === "invoices";
  const title = billing ? sample({ en: "Invoices", ko: "인보이스" }) : sample({ en: "Purchase history", ko: "구매 이력" });
  const defaults = { q: "", status: billing ? "overdue" : ALL, from: "", due: "" };
  const q = useTableQuery<Filters>(
    { page: 1, pageSize: 2, sort: null, tab: null, filters: defaults },
    { sync: "url", allowed: { sortKeys: billing ? ["total", "due"] : [], pageSizes: [2] } },
  );
  const { q: search = "", status: requested = "" } = q.state.filters;
  const status = [ALL, "overdue", "unpaid", "paid"].includes(requested) ? requested : defaults.status;
  const from = validDay(q.state.filters.from);
  const due = validDay(q.state.filters.due);
  const change = (key: keyof Filters, value: string) => q.setFilters((old) => ({ ...old, [key]: value }));
  const needle = search.trim().toLowerCase();
  const records: Row[] = billing ? invoices : customers;
  const matched = records.filter((row) => {
    if (!`${row.id} ${row.name}`.toLowerCase().includes(needle)) return false;
    if (!("due" in row)) return true;
    if ((from && row.due < from) || (due && row.due > due)) return false;
    if (status === "overdue") return !row.paid && row.due < asOf;
    if (status === "unpaid") return !row.paid;
    return status !== "paid" || row.paid;
  });
  const { rows, total } = sampleQuery(matched, q.state);
  const { selected, setSelected } = useRecordSelection({ query: q.state, ids: billing && result === "ready" ? rows.map(row => row.id) : [] });
  const amount = formatMoney(matched.reduce((sum, row) => sum + row.total, 0));
  const pages = Math.max(1, Math.ceil(total / q.state.pageSize));
  const { page } = q.state;
  const { setPage } = q;
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages, setPage]);

  const Records = billing ? ResponsiveRecords<Row> : RecordTable<Row>;
  const filters = (
    <>
      <ListToolbar
        query={search}
        onQueryChange={(value) => change("q", value)}
        searchLabel={sample({ en: `Search ${title}`, ko: `${title} 검색` })}
        searchPlaceholder={billing ? sample({ en: "Name or ID", ko: "고객사·번호" }) : sample({ en: "Customer ID", ko: "고객 번호" })}
        filter={billing ? {
          label: sample({ en: "Payment status", ko: "결제 상태" }),
          allLabel: sample({ en: "All statuses", ko: "모든 상태" }),
          options: [
            { value: "overdue", label: sample({ en: "Overdue", ko: "연체" }) },
            { value: "unpaid", label: sample({ en: "Unpaid", ko: "미결제" }) },
            { value: "paid", label: sample({ en: "Paid", ko: "결제 완료" }) },
          ],
          value: status,
          onChange: (value) => change("status", value),
        } : undefined}
      />
      {billing && (
        <details className="min-w-0 text-body-sm" open={Boolean(from || due)}>
          <summary className="cursor-pointer py-2xs">{sample({ en: "Due dates", ko: "납기일 범위" })}</summary>
          {(["from", "due"] as const).map((key) => (
            <label key={key} className="flex min-w-0 flex-wrap items-center gap-xs text-body-sm">
              {key === "from" ? sample({ en: "Due from", ko: "납기일 시작" }) : sample({ en: "Due through", ko: "납기일 종료" })}
              <Input type="date" value={key === "from" ? from : due} onChange={(event) => change(key, event.target.value)} />
            </label>
          ))}
        </details>
      )}
    </>
  );

  return (
    <ListDetail title={title} filters={filters} ids={rows.map((row) => row.id)} load={billing ? loadInvoice : loadCustomer}>
      {(trigger, active) => {
        const columns: DataTableColumn<Row>[] = [
          { key: "id", header: billing ? sample({ en: "Invoice", ko: "인보이스" }) : sample({ en: "Customer ID", ko: "고객 번호" }), cell: (row) => trigger(row.id) },
          { key: "name", header: sample({ en: "Customer", ko: "고객" }), cell: (row) => row.name },
          { key: "total", header: sample({ en: "Amount", ko: "금액" }), align: "right", sortable: billing && !active, sortFirst: "desc", cell: (row) => formatMoney(row.total) },
        ];
        if (billing) columns.push(
          { key: "status", header: sample({ en: "Status", ko: "결제 상태" }), cell: (row) => "due" in row && payment(row) },
          { key: "due", header: sample({ en: "Due", ko: "납기일" }), sortable: !active, cell: (row) => "due" in row && date(row.due) },
          { key: "issued", header: sample({ en: "Issued", ko: "발행일" }), cell: (row) => "issued" in row && date(row.issued) },
        );
        if (result === "error") return (
          <ListError
            title={sample({ en: `Couldn't load ${title}`, ko: `${title} 목록을 불러오지 못했어요` })}
            description={sample({ en: "Check your connection and try again.", ko: "연결을 확인하고 다시 시도해 주세요." })}
            onRetry={onRetry}
          />
        );
        return (
          <VStack gap="md">
            {result === "ready" && (
              <div className="flex flex-wrap items-baseline justify-between gap-xs">
                <p role="status" className="text-heading-sm font-semibold wrap-anywhere">
                  {sample({ en: `Matches: ${total} · Total: ${amount}`, ko: `검색 결과 ${total}건 합계 · ${amount}` })}
                </p>
                {billing && <p className="text-body-sm text-fg-subtle">{sample({ en: `As of ${date(asOf)}`, ko: `${date(asOf)} 기준` })}</p>}
              </div>
            )}
            {selected.length > 0 && (
              <BulkActions summary={selectedTotal(rows.filter(row => selected.includes(row.id)).map(row => row.total))}>
                <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                  {sample({ en: "Clear selection", ko: "선택 해제" })}
                </Button>
              </BulkActions>
            )}
            {result === "ready" && !total ? (
              !active && <ListEmpty kind="no-results" query={search} filtered={billing} onClear={() => q.setFilters({ ...defaults, status: ALL })} />
            ) : (
              <Records
                primaryKeys={["id", "status", "total"]}
                label={title}
                columns={columns}
                rows={result === "loading" ? [] : rows}
                getRowId={(row) => row.id}
                selected={billing ? selected : undefined}
                onSelectedChange={billing ? setSelected : undefined}
                sort={q.state.sort}
                onSortChange={q.setSort}
                loading={result === "loading"}
                loadingRows={2}
                loadingLabel={sample({ en: "Loading records", ko: "목록을 불러오고 있어요" })}
              />
            )}
            {result === "ready" && !active && pages > 1 && (
              <Pagination
                page={Math.min(page, pages)}
                pageCount={pages}
                onPageChange={setPage}
                labels={sample({ en: undefined, ko: { navigation: "목록 페이지", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" } })}
              />
            )}
          </VStack>
        );
      }}
    </ListDetail>
  );
}
