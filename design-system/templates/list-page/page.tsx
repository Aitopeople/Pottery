import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { VStack } from "@/components/ui/stack";
import { formatCount, josa } from "@/lib/format";
import { sample } from "@/lib/sample";
import { content as exampleContent, type Row } from "./content";
import { BulkActions } from "./parts/BulkActions";
import { ACTIONS, fieldColumns, fieldText } from "./parts/FieldColumns";
import { ListEmpty } from "./parts/ListEmpty";
import { ListError } from "./parts/ListError";
import { ListLoading } from "./parts/ListLoading";
import { ALL, ListToolbar } from "./parts/ListToolbar";
import { RecordTable } from "./parts/RecordTable";
import type { ListContent } from "./parts/types";

export interface ListPageProps {
  /** What the list holds: its records, fields, statuses and actions (content.ts). */
  content?: ListContent<Row>;
  /** `loading` before the first answer, `error` when it failed. Passed in, so each state can be shown alone. */
  status?: "ready" | "loading" | "error";
  /** Load again after an error. */
  onRetry?: () => void;
  /** The search to start with, such as one restored from the address bar. */
  defaultQuery?: string;
  /** Rows per page. */
  pageSize?: number;
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * List page: which records there are, and what can be done with them. The frame is PageShell's; the
 * sections below follow template.md: toolbar in the filters row, then one of loading, error, empty or the
 * table, then pagination. Everything about the records comes from `content`.
 */
export function ListPage({ content = exampleContent, status = "ready", onRetry = () => {}, defaultQuery = "", pageSize = 8 }: ListPageProps) {
  const { entity, text, fields, rows: records, rowId, statuses = [], bulkActions = [] } = content;
  const [query, setQuery] = useState(defaultQuery);
  const [filter, setFilter] = useState(ALL);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const statusField = fields.find((f) => f.kind === "status")?.key;
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const searched = fields.filter((f) => f.searchable).flatMap((f) => (f.secondary ? [f.key, f.secondary] : [f.key]));
    return records.filter(
      (r) =>
        (filter === ALL || !statusField || String(r[statusField]) === filter) &&
        (!q || searched.some((key) => fieldText(r, key).toLowerCase().includes(q))),
    );
  }, [records, fields, statusField, query, filter]);
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const rows = matches.slice((page - 1) * pageSize, page * pageSize);
  const columns = fieldColumns(content);
  const selectable = bulkActions.length > 0;

  const firstUse = status === "ready" && records.length === 0;
  const narrowed = query.trim() !== "" || filter !== ALL;
  // The page's own sentences, written from what one row is.
  const { one, other } = entity.en;
  const { noun, counter } = entity.ko;
  const tableLabel = sample({ en: capitalize(other), ko: `${noun} 목록` });
  const selectedWords = { en: { one: `${one} selected`, other: `${other} selected` }, ko: { noun: `선택한 ${noun}`, counter } };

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
      title={text.title}
      // While loading, a blank line (a no-break space, which does not collapse) holds the count's place so the
      // toolbar does not move when it arrives.
      description={status === "loading" ? " " : status === "ready" && !firstUse ? formatCount(records.length, entity) : undefined}
      actions={text.create && <Button>{text.create}</Button>}
      filters={
        firstUse ? undefined : (
          <ListToolbar
            query={query}
            onQueryChange={search}
            searchPlaceholder={text.searchPlaceholder}
            searchLabel={sample({ en: `Search ${other}`, ko: `${noun} 검색` })}
            filter={
              statusField && statuses.length > 0
                ? {
                    label: sample({ en: `${capitalize(one)} status`, ko: `${noun} 상태` }),
                    allLabel: sample({ en: "All statuses", ko: "모든 상태" }),
                    options: statuses.map((s) => ({ value: s.value, label: s.label })),
                    value: filter,
                    onChange: narrow,
                  }
                : undefined
            }
          />
        )
      }
    >
      {status === "loading" ? (
        <ListLoading
          label={tableLabel}
          status={sample({ en: `Loading ${other}`, ko: `${josa(noun, "을/를")} 불러오고 있어요` })}
          columns={columns.map((c) => ({ key: c.key, header: c.header, align: c.align, control: c.key === ACTIONS }))}
          rows={pageSize}
          selectable={selectable}
        />
      ) : status === "error" ? (
        <ListError
          title={sample({ en: `Couldn't load ${other}`, ko: `${josa(noun, "을/를")} 불러오지 못했어요` })}
          description={sample({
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
            <BulkActions summary={formatCount(selected.length, selectedWords)}>
              {bulkActions.map((action) => (
                <Button key={action.id} variant="secondary" size="sm" onClick={() => action.onSelect?.(selected)}>
                  {action.label(selected.length)}
                </Button>
              ))}
              <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
                {sample({ en: "Clear selection", ko: "선택 해제" })}
              </Button>
            </BulkActions>
          )}
          <RecordTable
            label={tableLabel}
            columns={columns}
            rows={rows}
            getRowId={rowId}
            selected={selectable ? selected : undefined}
            onSelectedChange={selectable ? setSelected : undefined}
          />
          {pageCount > 1 && (
            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
              labels={sample({ en: undefined, ko: { navigation: `${noun} 목록 페이지`, previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" } })}
            />
          )}
        </VStack>
      )}
      {status === "ready" && !firstUse && (
        <span role="status" className="sr-only">
          {narrowed ? formatCount(matches.length, entity) : ""}
        </span>
      )}
    </PageShell>
  );
}
