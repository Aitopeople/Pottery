import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { useFormat } from "@/components/ui/pottery-provider";
import { VStack } from "@/components/ui/stack";
import { josa, type Format } from "@/lib/format";
import { useTableQuery, type TableQueryRouter } from "@/lib/table-query";
import { contentIn, type Row } from "./content";
import { BulkActions } from "../shared/parts/BulkActions";
import { cardKeys, fieldColumns, fieldText } from "../shared/parts/FieldColumns";
import { ListDetail, type ListDetailProps } from "./parts/ListDetail";
import { ListEmpty } from "../shared/parts/ListEmpty";
import { ListError } from "../shared/parts/ListError";
import { ALL, ListToolbar } from "../shared/parts/ListToolbar";
import { RecordTable, selectedTotal, useRecordSelection } from "../shared/parts/RecordTable";
import { ResponsiveRecords } from "../shared/parts/ResponsiveRecords";
import { sampleQuery } from "../shared/parts/sampleQuery";
import type { ListContent } from "./parts/types";

export interface ListPageProps {
  /** What the list holds: its records, fields, statuses and actions (content.ts). */
  content?: ListContent<Row>;
  /** `loading` before the first answer, `error` when it failed. Your loader's state; passed in, so each state can be shown alone. */
  status?: "ready" | "loading" | "error";
  /** A new page, sort or search is on its way: the rows give way to skeleton rows, the toolbar and headers stay. */
  fetching?: boolean;
  /** Load again after an error. */
  onRetry?: () => void;
  /** The app's router, so links and Back change the list. See `TableQueryRouter` in `@/lib/table-query`. */
  router?: TableQueryRouter;
  /** The search when the address bar has none. */
  defaultQuery?: string;
  /** Rows per page. */
  pageSize?: number;
  /** "lookup" folds secondary fields on narrow screens. false keeps the table, true shows all fields with page-scoped selection. */
  responsive?: boolean | "lookup";
  /** A stable, authorized detail loader. The sample only reads its own in-memory records. */
  loadDetail?: ListDetailProps["load"];
}

/** The list's own filters in the URL: `?q=…&status=…`. */
type ListFilters = { q: string; status: string };

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * List page: which records there are, and what can be done with them. The frame is PageShell's; the
 * sections below follow template.md: toolbar in the filters row, then one of error, empty or the table (which
 * shows its own loading rows), then pagination. Everything about the records comes from `content`.
 *
 * The page, sort, search and filter live in the URL (`useTableQuery`), so a reload, a shared link and Back
 * bring the same list back. The page never fetches: it passes `q.state` to the loader, and shows what comes back.
 */
const sampleDetail = (f: Format, content: ListContent<Row>): ListDetailProps["load"] => async id => {
  const row = content.rows.find(item => content.rowId(item) === id);
  if (!row) return "missing";
  const columns = fieldColumns(f, { ...content, rowActions: [] });
  return { content: <dl className="flex flex-col gap-sm">
    {columns.slice(1).map(col => <div key={col.key} className="flex flex-wrap justify-between gap-xs">
      <dt className="text-fg-subtle">{col.header}</dt>
      <dd className="min-w-0 [&_.whitespace-nowrap]:whitespace-normal">{col.cell(row)}</dd>
    </div>)}
  </dl> };
};

export function ListPage({ content: given, responsive = given ? false : "lookup", loadDetail, ...props }: ListPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  // The sample's loader reads the sample's rows. Your own content brings its own loader.
  const sampleLoad = useMemo(() => (given ? undefined : sampleDetail(f, content)), [given, f, content]);
  return <ListView content={content} responsive={responsive} loadDetail={loadDetail ?? sampleLoad} {...props} />;
}

/** The same list over another record type, as in the member story. */
export function ListView<T>({ content, status = "ready", fetching = false, onRetry = () => {}, router, defaultQuery = "", pageSize = 8, responsive, summary, amount, filterLabels, loadDetail }:
  Omit<ListPageProps, "content"> & {
    content: ListContent<T>;
    summary?: (matched: T[]) => string;
    amount?: (row: T) => number;
    filterLabels?: { label: string; allLabel: string };
  }) {
  const f = useFormat();
  const { entity, text, fields, rows: records, rowId, statuses = [], bulkActions = [], defaultSort } = content;
  const q = useTableQuery<ListFilters>(
    { page: 1, pageSize, sort: defaultSort ?? null, tab: null, filters: { q: defaultQuery, status: ALL } },
    { sync: "url", router, allowed: { sortKeys: fields.filter((field) => field.sortable).map((field) => field.key) } },
  );
  const query = q.state.filters.q ?? "";
  const filter = q.state.filters.status || ALL;

  // ↓ Your loader goes here, given q.state: useQuery({ queryKey: ["…", q.state], queryFn: () => api.list(q.state) }),
  //   SWR, or a route loader. Its pending, error and fetching flags are `status` and `fetching` above.
  //   sampleQuery stands in for the server, so the template runs on content.rows alone.
  const statusField = fields.find((field) => field.kind === "status")?.key;
  // Add every filter here. Derive any summary from matched before sorting and paging.
  const matched = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const searched = fields.filter((field) => field.searchable).flatMap((field) => (field.secondary ? [field.key, field.secondary] : [field.key]));
    return records.filter(
      (r) =>
        (filter === ALL || !statusField || String(r[statusField]) === filter) &&
        (!needle || searched.some((key) => fieldText(r, key).toLowerCase().includes(needle))),
    );
  }, [records, fields, statusField, query, filter]);
  const { rows, total } = useMemo(() => sampleQuery(matched, q.state), [matched, q.state]);

  const pageCount = Math.max(1, Math.ceil(total / q.state.pageSize));
  // A page past the last one (an old link, or the last row of a page gone): go to the last page there is.
  const { page } = q.state;
  const { setPage } = q;
  useEffect(() => {
    if (status === "ready" && !fetching && page > pageCount) setPage(pageCount);
  }, [status, fetching, page, pageCount, setPage]);

  const selectable = bulkActions.length > 0 || !!amount;
  const Records = responsive ? ResponsiveRecords : RecordTable;
  const { selected, setSelected } = useRecordSelection(responsive === true || amount ? {
    query: q.state,
    refreshing: fetching && status === "ready" && selectable,
    ids: selectable && status === "ready" && !fetching ? rows.map(rowId) : [],
  } : undefined);
  const narrowed = query.trim() !== "" || filter !== ALL;
  const firstUse = status === "ready" && !fetching && total === 0 && !narrowed;
  // The page's own sentences, written from what one row is.
  const { one, other } = entity.en;
  const { noun, counter } = entity.ko;
  const tableLabel = f.text({ en: capitalize(other), ko: `${noun} 목록` });
  const loadingLabel = f.text({ en: `Loading ${other}`, ko: `${josa(noun, "을/를")} 불러오고 있어요` });
  const selectedWords = { en: { one: `${one} selected`, other: `${other} selected` }, ko: { noun: `선택한 ${noun}`, counter } };

  const search = (next: string) => q.setFilters((old) => ({ ...old, q: next }));
  const narrow = (next: string) => q.setFilters((old) => ({ ...old, status: next }));

  const header = {
      title: text.title,
      // While loading, a blank line (a no-break space, which does not collapse) holds the count's place so the
      // toolbar does not move when it arrives.
      description: status === "loading" ? " " : status === "ready" && !firstUse
        ? summary && !fetching ? summary(matched) : f.count(total, entity)
        : undefined,
      actions: text.create && <Button>{text.create}</Button>,
      filters:
        firstUse ? undefined : (
          <ListToolbar
            query={query}
            onQueryChange={search}
            searchPlaceholder={text.searchPlaceholder}
            searchLabel={f.text({ en: `Search ${other}`, ko: `${noun} 검색` })}
            filter={
              statusField && statuses.length > 0
                ? {
                    label: filterLabels?.label ?? f.text({ en: `${capitalize(one)} status`, ko: `${noun} 상태` }),
                    allLabel: filterLabels?.allLabel ?? f.text({ en: "All statuses", ko: "모든 상태" }),
                    options: statuses.map((s) => ({ value: s.value, label: s.label })),
                    value: filter,
                    onChange: narrow,
                  }
                : undefined
            }
          />
        ),
  };
  function list(...detail: Parameters<ListDetailProps["children"]> | []) {
    const [trigger, active, open] = detail;
    const columns = fieldColumns<T>(f, {
      ...content,
      rowActions: content.rowActions?.map(action =>
        open && action.id === "view" && !action.onSelect ? { ...action, onSelect: (row: T) => open(rowId(row)) } : action),
    });
    if (trigger && columns[0] && fields[0]?.kind === "id" && !fields[0].cell) columns[0].cell = row => trigger(rowId(row));
    if (active) for (const column of columns) column.sortable = false;
    return <>
      {status === "error" ? (
        <ListError
          title={f.text({ en: `Couldn't load ${other}`, ko: `${josa(noun, "을/를")} 불러오지 못했어요` })}
          description={f.text({
            en: "The connection to the server was lost. Check your network and try again.",
            ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요.",
          })}
          onRetry={onRetry}
        />
      ) : firstUse ? (
        <ListEmpty
          kind="first-use"
          title={text.firstUse.title}
          description={text.firstUse.description}
          action={text.firstUse.action && <Button variant="secondary">{text.firstUse.action}</Button>}
        />
      ) : status === "ready" && !fetching && total === 0 ? (
        <ListEmpty kind="no-results" query={query} filtered={filter !== ALL} onClear={() => q.setFilters({ q: "", status: ALL })} />
      ) : (
        <VStack gap="md">
          {selected.length > 0 && (
            <BulkActions summary={amount ? selectedTotal(f, rows.filter(row => selected.includes(rowId(row))).map(amount)) : f.count(selected.length, selectedWords)}>
              {bulkActions.map((action) => (
                <Button key={action.id} variant="secondary" size="sm" onClick={() => action.onSelect?.(selected)}>
                  {action.label(selected.length)}
                </Button>
              ))}
              <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
                {f.text({ en: "Clear selection", ko: "선택 해제" })}
              </Button>
            </BulkActions>
          )}
          <Records
            compareKeys={responsive === false ? fields.filter(field => field.compare).map(field => field.key) : undefined}
            primaryKeys={responsive === "lookup" ? cardKeys(content) : undefined}
            label={tableLabel}
            columns={columns}
            rows={status === "loading" ? [] : rows}
            getRowId={rowId}
            selected={selectable ? selected : undefined}
            onSelectedChange={selectable ? setSelected : undefined}
            sort={q.state.sort}
            onSortChange={q.setSort}
            loading={status === "loading" || fetching}
            reserveRows={pageCount > 1 ? q.state.pageSize : undefined}
            loadingRows={status === "loading" ? q.state.pageSize : undefined}
            loadingLabel={loadingLabel}
          />
          {!active && status === "ready" && pageCount > 1 && (
            <Pagination
              pending={fetching}
              page={Math.min(page, pageCount)}
              pageCount={pageCount}
              onPageChange={setPage}
              labels={f.text({ en: undefined, ko: { navigation: `${noun} 목록 페이지`, previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" } })}
            />
          )}
        </VStack>
      )}
      {status !== "error" && !firstUse && (
        <span role="status" className="sr-only">
          {status === "loading" || fetching ? loadingLabel : narrowed ? f.count(total, entity) : ""}
        </span>
      )}
    </>;
  }
  return loadDetail
    ? <ListDetail frame={props => <PageShell scrollbarGutter="stable" width="wide" {...props} />} {...header} ids={rows.map(rowId)} load={loadDetail} suspended={status !== "ready" || fetching}>{list}</ListDetail>
    : <PageShell scrollbarGutter="stable" {...header}>{list()}</PageShell>;
}
