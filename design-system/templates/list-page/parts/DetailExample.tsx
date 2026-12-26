import { useEffect, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { useFormat } from "@/components/ui/pottery-provider";
import { VStack } from "@/components/ui/stack";
import type { Format } from "@/lib/format";
import { useTableQuery } from "@/lib/table-query";
import { ListDetail } from "./ListDetail";
import { ListEmpty } from "../../shared/parts/ListEmpty";
import { ListError } from "../../shared/parts/ListError";
import { ALL, ListToolbar } from "../../shared/parts/ListToolbar";
import { BulkActions } from "../../shared/parts/BulkActions";
import { RecordTable, selectedTotal, useRecordSelection } from "../../shared/parts/RecordTable";
import { ResponsiveRecords } from "../../shared/parts/ResponsiveRecords";
import { sampleQuery } from "../../shared/parts/sampleQuery";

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
/** A billing day has no time zone, so it never moves. */
const date = (f: Format, value: string) => f.day(new Date(value + "T00:00:00"));
const invoicesIn = (f: Format): Invoice[] => [40_000, 60_000, 73_400, 90_000, 12_000, 99_000].map((total, i) => ({
  id: `INV-00${i + 1}`,
  name: i < 2 ? f.text({ en: "Birch", ko: "버치" }) : f.text({ en: "Alder", ko: "앨더" }),
  total,
  issued: `2026-11-${21 + i}`,
  due: `2026-12-0${1 + i}`,
  paid: i === 4,
}));
const customers: Customer[] = [
  { id: "CUS-001", name: "O***", purchases: [{ date: "2026-12-04", amount: 31_200 }, { date: "2026-11-29", amount: 300_000 }] },
  { id: "CUS-002", name: "N***", purchases: [{ date: "2026-12-01", amount: 269_600 }] },
].map((row) => ({ ...row, total: row.purchases.reduce((sum, purchase) => sum + purchase.amount, 0) }));

function payment(f: Format, { paid, due }: Invoice) {
  if (paid) return <Badge tone="success">{f.text({ en: "Paid", ko: "결제 완료" })}</Badge>;
  if (due < asOf) return <Badge tone="warning">{f.text({ en: "Overdue", ko: "연체" })}</Badge>;
  return <Badge>{f.text({ en: "Unpaid", ko: "미결제" })}</Badge>;
}

// Stand-ins for two authorized detail endpoints. A direct link need not be on the current list page.
function loader(f: Format, records: Row[]) {
  return async (id: string) => {
    const row = records.find((record) => record.id === id);
    if (!row) return "missing" as const;
    return {
      content: (
        <VStack gap="md">
          <p>{row.name}</p>
          {"due" in row ? (
            <>
              <div>{payment(f, row)}</div>
              <p>{f.text({ en: "Issued", ko: "발행일" })} · {date(f, row.issued)}</p>
              <p>{f.text({ en: "Due", ko: "납기일" })} · {date(f, row.due)}</p>
            </>
          ) : (
            <ul className="flex flex-col gap-sm">
              {row.purchases.map(({ date: day, amount }) => (
                <li key={day} className="flex flex-wrap justify-between gap-xs">
                  <span>{date(f, day)}</span><span>{f.money(amount)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-line pt-sm font-semibold">{f.text({ en: "Total", ko: "합계" })} · {f.money(row.total)}</p>
        </VStack>
      ),
    };
  };
}

interface ExampleProps {
  kind: Kind;
  status?: "ready" | "loading" | "error";
  onRetry?: () => void;
}

/** Narrow invoices keep the comparison fields visible, with dates and customer on demand. */
export function DetailExample({ kind, status: result = "ready", onRetry = () => {} }: ExampleProps) {
  const f = useFormat();
  const billing = kind === "invoices";
  const records = useMemo<Row[]>(() => (billing ? invoicesIn(f) : customers), [billing, f]);
  const load = useMemo(() => loader(f, records), [f, records]);
  const title = billing ? f.text({ en: "Invoices", ko: "인보이스" }) : f.text({ en: "Purchase history", ko: "구매 이력" });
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
  const amount = f.money(matched.reduce((sum, row) => sum + row.total, 0));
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
        searchLabel={f.text({ en: `Search ${title}`, ko: `${title} 검색` })}
        searchPlaceholder={billing ? f.text({ en: "Name or ID", ko: "고객사·번호" }) : f.text({ en: "Customer ID", ko: "고객 번호" })}
        filter={billing ? {
          label: f.text({ en: "Payment status", ko: "결제 상태" }),
          allLabel: f.text({ en: "All statuses", ko: "모든 상태" }),
          options: [
            { value: "overdue", label: f.text({ en: "Overdue", ko: "연체" }) },
            { value: "unpaid", label: f.text({ en: "Unpaid", ko: "미결제" }) },
            { value: "paid", label: f.text({ en: "Paid", ko: "결제 완료" }) },
          ],
          value: status,
          onChange: (value) => change("status", value),
        } : undefined}
      />
      {billing && (
        <details className="min-w-0 text-body-sm" open={Boolean(from || due)}>
          <summary className="cursor-pointer py-2xs">{f.text({ en: "Due dates", ko: "납기일 범위" })}</summary>
          {(["from", "due"] as const).map((key) => (
            <label key={key} className="flex min-w-0 flex-wrap items-center gap-xs text-body-sm">
              {key === "from" ? f.text({ en: "Due from", ko: "납기일 시작" }) : f.text({ en: "Due through", ko: "납기일 종료" })}
              <Input type="date" value={key === "from" ? from : due} onChange={(event) => change(key, event.target.value)} />
            </label>
          ))}
        </details>
      )}
    </>
  );

  return (
    <ListDetail title={title} filters={filters} ids={rows.map((row) => row.id)} load={load}>
      {(trigger, active) => {
        const columns: DataTableColumn<Row>[] = [
          { key: "id", header: billing ? f.text({ en: "Invoice", ko: "인보이스" }) : f.text({ en: "Customer ID", ko: "고객 번호" }), cell: (row) => trigger(row.id) },
          { key: "name", header: f.text({ en: "Customer", ko: "고객" }), cell: (row) => row.name },
          { key: "total", header: f.text({ en: "Amount", ko: "금액" }), align: "right", sortable: billing && !active, sortFirst: "desc", cell: (row) => f.money(row.total) },
        ];
        if (billing) columns.push(
          { key: "status", header: f.text({ en: "Status", ko: "결제 상태" }), cell: (row) => "due" in row && payment(f, row) },
          { key: "due", header: f.text({ en: "Due", ko: "납기일" }), sortable: !active, cell: (row) => "due" in row && date(f, row.due) },
          { key: "issued", header: f.text({ en: "Issued", ko: "발행일" }), cell: (row) => "issued" in row && date(f, row.issued) },
        );
        if (result === "error") return (
          <ListError
            title={f.text({ en: `Couldn't load ${title}`, ko: `${title} 목록을 불러오지 못했어요` })}
            description={f.text({ en: "Check your connection and try again.", ko: "연결을 확인하고 다시 시도해 주세요." })}
            onRetry={onRetry}
          />
        );
        return (
          <VStack gap="md">
            {result === "ready" && (
              <div className="flex flex-wrap items-baseline justify-between gap-xs">
                <p role="status" className="text-heading-sm font-semibold wrap-anywhere">
                  {f.text({ en: `Matches: ${total} · Total: ${amount}`, ko: `검색 결과 ${total}건 합계 · ${amount}` })}
                </p>
                {billing && <p className="text-body-sm text-fg-subtle">{f.text({ en: `As of ${date(f, asOf)}`, ko: `${date(f, asOf)} 기준` })}</p>}
              </div>
            )}
            {selected.length > 0 && (
              <BulkActions summary={selectedTotal(f, rows.filter(row => selected.includes(row.id)).map(row => row.total))}>
                <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                  {f.text({ en: "Clear selection", ko: "선택 해제" })}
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
                loadingLabel={f.text({ en: "Loading records", ko: "목록을 불러오고 있어요" })}
              />
            )}
            {result === "ready" && !active && pages > 1 && (
              <Pagination
                page={Math.min(page, pages)}
                pageCount={pages}
                onPageChange={setPage}
                labels={f.text({ en: undefined, ko: { navigation: "목록 페이지", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" } })}
              />
            )}
          </VStack>
        );
      }}
    </ListDetail>
  );
}
