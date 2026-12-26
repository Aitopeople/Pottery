import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ExportDialogProps } from "@/components/ui/export-dialog";
import type { ImportDialogProps } from "@/components/ui/import-dialog";
import { PageShell } from "@/components/ui/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { useFormat } from "@/components/ui/pottery-provider";
import { VStack } from "@/components/ui/stack";
import { josa, type Format } from "@/lib/format";
import { useTableQuery, type TableQueryRouter } from "@/lib/table-query";
import { BulkActions } from "../shared/parts/BulkActions";
import { cardKeys, fieldColumns } from "../shared/parts/FieldColumns";
import { ListEmpty } from "../shared/parts/ListEmpty";
import { ListError } from "../shared/parts/ListError";
import { ResponsiveRecords } from "../shared/parts/ResponsiveRecords";
import { contentIn, sampleFailuresIn, type Row } from "./content";
import { BulkResult } from "./parts/BulkResult";
import { ExportAction } from "./parts/ExportAction";
import { ImportAction } from "./parts/ImportAction";
import { MoveReason } from "./parts/MoveReason";
import { type QueueFilters, QueueSearch } from "./parts/QueueSearch";
import { QueueTabs } from "./parts/QueueTabs";
import { sampleQueue } from "./parts/sampleQueue";
import type { MoveResult, QueueContent, QueueMove } from "./parts/types";

export interface QueuePageProps {
  /** What waits here: the requests, their fields, stages, moves and search (content.ts). */
  content?: QueueContent<Row>;
  /** `loading` before the first answer, `error` when it failed. Your loader's state; passed in, so each state can be shown alone. */
  status?: "ready" | "loading" | "error";
  /** A new tab, page, sort or search is on its way: the rows give way to skeleton rows; tabs and search stay. */
  fetching?: boolean;
  /** Load again after an error. */
  onRetry?: () => void;
  /**
   * Move rows to another stage. Resolve with the rows the server moved and the ones it could not, each with its
   * reason; reject when the request itself failed (nothing moved).
   */
  onMove?: (ids: string[], move: QueueMove, reason?: string) => Promise<MoveResult>;
  /** Make the export file (the product's job). */
  onExport?: ExportDialogProps["onExport"];
  /** Read and save an imported file (the product's job), and report how many rows went in. */
  onImport?: ImportDialogProps["onImport"];
  onDownloadTemplate?: () => void;
  /** Open the import dialog with this file chosen: for a story of what an import reports. */
  importFile?: File;
  /** The app's router, so links and Back change the list. See `TableQueryRouter` in `@/lib/table-query`. */
  router?: TableQueryRouter;
  /** The search when the address bar has none. */
  defaultFilters?: Partial<QueueFilters>;
  /** Start with date and ID filters expanded or collapsed. Omit to adapt to available space. */
  defaultSearchExpanded?: boolean;
  /** Rows per page. */
  pageSize?: number;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Stands in for the server's move: the rows in `sampleFailuresIn` fail with their reason, the rest move. */
const sampleMove = (f: Format) => async (ids: string[]): Promise<MoveResult> => {
  await wait(300);
  const sampleFailures = sampleFailuresIn(f);
  return { moved: ids.filter((id) => !(id in sampleFailures)), failed: ids.filter((id) => id in sampleFailures).map((id) => ({ id, reason: sampleFailures[id] })) };
};
async function sampleExport() {
  await wait(400);
}
async function sampleImport() {
  await wait(400);
  return { succeeded: 46, failed: 3, downloadFailures: () => {} };
}

/** What the last bulk move did, for BulkResult. */
type Outcome = { move: QueueMove; reason?: string } & ({ result: MoveResult; asked: number } | { error: true; ids: string[] });

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * Queue page: which requests wait, and how to move them on. A variant of list-page: the frame is PageShell's,
 * the search panel sits above a tab per stage, and the open tab holds the bulk bar, the table and pagination.
 * Everything about the requests comes from `content`.
 *
 * The tab, page, sort and search live in the URL (`useTableQuery`). The page never fetches: it passes `q.state`
 * to the loader and `onMove` to the server, and shows what comes back.
 */
export function QueuePage({
  content: given,
  router,
  status = "ready",
  fetching = false,
  onRetry = () => {},
  onMove,
  onExport = sampleExport,
  onImport = sampleImport,
  onDownloadTemplate = () => {},
  importFile,
  defaultFilters,
  defaultSearchExpanded,
  pageSize = 10,
}: QueuePageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const { entity, text, statuses, moves, rowId, defaultSort, dateBases } = content;
  const emptyFilters = useMemo<QueueFilters>(() => ({ q: "", ids: [], basis: dateBases[0]?.value ?? "", from: "", to: "" }), [dateBases]);
  const q = useTableQuery<QueueFilters>(
    { page: 1, pageSize, sort: defaultSort ?? null, tab: content.defaultStatus, filters: { ...emptyFilters, ...defaultFilters } },
    { sync: "url", router, allowed: { tabs: statuses.map((s) => s.value), sortKeys: content.fields.filter((field) => field.sortable).map((field) => field.key) } },
  );
  const tab = q.state.tab ?? content.defaultStatus;
  const filters = useMemo(() => ({ ...emptyFilters, ...q.state.filters }), [emptyFilters, q.state.filters]);
  // The panel's conditions as they are edited; Search applies them. Back and Forward bring the applied ones back.
  const [draft, setDraft] = useState<QueueFilters>(filters);
  const applied = JSON.stringify(q.state.filters);
  const [restored, setRestored] = useState(applied);
  if (restored !== applied) {
    setRestored(applied);
    setDraft({ ...emptyFilters, ...(JSON.parse(applied) as Partial<QueueFilters>) });
  }

  const [selected, setSelected] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  function returnToRows() {
    const current = panel.current;
    const row = current?.querySelector<HTMLElement>(':is([data-record], tbody tr) [role="checkbox"][aria-checked="true"]')
      ?? current?.querySelector<HTMLElement>(':is([data-record], tbody tr) [role="checkbox"]');
    (row ?? current)?.focus();
  }
  const [asking, setAsking] = useState<QueueMove | null>(null);
  // The sample's own store of moved rows. With a server, the loader fetches again after a move instead.
  const [movedTo, setMovedTo] = useState<Record<string, string>>({});
  const statusKey = content.fields.find((field) => field.kind === "status")?.key;
  const records = useMemo(
    () => (statusKey ? content.rows.map((r) => (movedTo[rowId(r)] ? { ...r, [statusKey]: movedTo[rowId(r)] } : r)) : content.rows),
    [content.rows, movedTo, rowId, statusKey],
  );

  // ↓ Your loader goes here, given q.state: useQuery({ queryKey: ["…", q.state], queryFn: () => api.queue(q.state) }).
  //   It answers one page of the tab's rows, the tab's total and every stage's count. Its pending, error and
  //   fetching flags are `status` and `fetching` above. sampleQueue stands in for the server.
  const { rows, total, counts } = useMemo(() => sampleQueue(content, records, { ...q.state, tab, filters }, f.timeZone), [content, records, q.state, tab, filters, f.timeZone]);

  const pageCount = Math.max(1, Math.ceil(total / q.state.pageSize));
  const { page, sort } = q.state;
  const { setPage } = q;
  useEffect(() => {
    if (status === "ready" && !fetching && page > pageCount) setPage(pageCount);
  }, [status, fetching, page, pageCount, setPage]);

  // Include history navigation. Late responses may update the store, never another stage's actions.
  const scope = useRef(0);
  const resetSelection = () => {
    setAsking(null);
    setSelected([]);
    setOutcome(null);
  };
  const permissions = JSON.stringify(moves.map(({ id, from, to, reason }) => [id, from, to, !!reason]));
  const access = useRef(0);
  useLayoutEffect(() => () => { access.current += 1; }, [permissions, status]);
  const stageKey = JSON.stringify([permissions, status, tab, applied]);
  const [acting, setActing] = useState(stageKey);
  if (acting !== stageKey) {
    setActing(stageKey);
    resetSelection();
  }
  useLayoutEffect(() => () => { scope.current += 1; }, [stageKey]);
  const search = (next: QueueFilters) => {
    scope.current += 1;
    resetSelection();
    q.setFilters(next);
  };
  const select = (ids: string[]) => {
    if (pending) return;
    setSelected(ids);
    // A new selection requires a new, explicit move and reason.
    if (outcome && ("error" in outcome || outcome.result.failed.length)) setOutcome(null);
  };

  const { one, other } = entity.en;
  const { noun, counter } = entity.ko;
  const stage = statuses.find((s) => s.value === tab) ?? statuses[0];
  const stageLabel = (value: string) => statuses.find((s) => s.value === value)?.label ?? value;
  const tableLabel = f.text({ en: `${capitalize(other)}: ${stage.label}`, ko: `${noun} 목록: ${stage.label}` });
  const loadingLabel = f.text({ en: `Loading ${other}`, ko: `${josa(noun, "을/를")} 불러오고 있어요` });
  const selectedWords = { en: { one: `${one} selected`, other: `${other} selected` }, ko: { noun: `선택한 ${noun}`, counter } };
  const count = (n: number) => f.count(n, entity);
  const narrowed = filters.q.trim() !== "" || filters.ids.length > 0 || filters.from !== "" || filters.to !== "";
  const nothingAtAll = status === "ready" && !fetching && !narrowed && Object.values(counts).every((n) => n === 0);
  const available = moves.filter((m) => m.from.includes(tab));
  const columns = fieldColumns(f, content);

  /** Move the rows, then report: the moved ones leave the stage, the failed ones stay selected for Try again. */
  const run = async (move: QueueMove, ids: string[], reason?: string) => {
    if (inFlight.current || !ids.length) return;
    inFlight.current = true;
    const origin = scope.current;
    const grant = access.current;
    setPending(true);
    try {
      const response = await (onMove ?? sampleMove(f))(ids, move, reason);
      if (grant !== access.current) return;
      const moved = new Set(response.moved.filter(id => ids.includes(id)));
      const result = { moved: [...moved], failed: response.failed.filter(row => ids.includes(row.id) && !moved.has(row.id)) };
      // Your loader fetches again here (queryClient.invalidateQueries); the sample moves the rows in its store.
      setMovedTo((m) => ({ ...m, ...Object.fromEntries(result.moved.map((id) => [id, move.to])) }));
      if (scope.current !== origin) return;
      setSelected(result.failed.map((row) => row.id));
      setOutcome({ move, reason, asked: ids.length, result });
    } catch {
      if (scope.current === origin) setOutcome({ move, reason, ids, error: true });
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };
  const start = (move: QueueMove) => (move.reason ? setAsking(move) : run(move, selected));

  const retry = () => outcome && run(outcome.move, "error" in outcome ? outcome.ids : outcome.result.failed.map((row) => row.id), outcome.reason);
  const dismiss = () => { returnToRows(); setOutcome(null); };
  const report = outcome && (() => {
    const to = stageLabel(outcome.move.to);
    if ("error" in outcome) {
      return (
        <BulkResult
          tone="danger"
          title={f.text({ en: `Couldn't move the ${other}. Nothing was changed`, ko: `${josa(noun, "을/를")} 옮기지 못했어요. 바뀐 것은 없어요` })}
          description={f.text({ en: "Check your connection and try again. They're still selected.", ko: "연결 상태를 확인하고 다시 시도해 주세요. 고른 행은 그대로예요." })}
          onRetry={retry}
          retrying={pending}
          onDismiss={dismiss}
        />
      );
    }
    const { moved, failed } = outcome.result;
    if (failed.length === 0) {
      return (
        <BulkResult
          tone="success"
          title={f.text({ en: `Moved ${count(moved.length)} to ${to}`, ko: `${josa(count(moved.length), "을/를")} '${to}' 단계로 옮겼어요` })}
          onDismiss={dismiss}
        />
      );
    }
    const why = f.text({ en: "They're still selected. Check each reason, then try again.", ko: "옮기지 못한 행은 선택한 채로 두었어요. 사유를 확인하고 다시 시도해 주세요." });
    return (
      <BulkResult
        tone={moved.length ? "warning" : "danger"}
        title={
          moved.length
            ? f.text({
                en: `Moved ${moved.length} of ${count(outcome.asked)} to ${to}. ${failed.length} couldn't be moved`,
                ko: `${count(outcome.asked)} 중 ${josa(`${moved.length}${counter}`, "을/를")} '${to}' 단계로 옮겼어요. ${josa(`${failed.length}${counter}`, "은/는")} 옮기지 못했어요`,
              })
            : f.text({ en: `Couldn't move ${count(failed.length)}`, ko: `${josa(count(failed.length), "을/를")} 옮기지 못했어요` })
        }
        description={why}
        failures={failed}
        onRetry={retry}
        retrying={pending}
        onDismiss={dismiss}
      />
    );
  })();

  return (
    <PageShell scrollbarGutter="stable"
      title={text.title}
      actions={
        <>
          {status === "ready" && total > 0 && (
            <Button variant="ghost" size="sm" onClick={returnToRows}>
              {f.text({ en: "Jump to results", ko: "목록 바로가기" })}
            </Button>
          )}
          <ImportAction title={text.import.title} description={text.import.description} onImport={onImport} onDownloadTemplate={onDownloadTemplate} defaultFile={importFile} />
          <ExportAction
            counts={{ page: rows.length, filtered: total, selected: selected.length }}
            columns={content.exportColumns}
            sensitive={content.exportSensitive}
            reasonExample={text.exportReason}
            onExport={onExport}
          />
        </>
      }
    >
      {nothingAtAll ? (
        <ListEmpty
          kind="first-use"
          title={text.firstUse.title}
          description={text.firstUse.description}
          action={text.firstUse.action && <Button variant="secondary">{text.firstUse.action}</Button>}
        />
      ) : (
        <>
          <QueueSearch
            applied={filters}
            defaultExpanded={defaultSearchExpanded}
            value={draft}
            onChange={setDraft}
            onSearch={() => search(draft)}
            onReset={() => {
              setDraft(emptyFilters);
              search(emptyFilters);
            }}
            text={text}
            bases={dateBases.map((b) => ({ value: b.value, label: b.label }))}
          />
          <QueueTabs
            panelRef={panel}
            label={f.text({ en: `${capitalize(one)} stages`, ko: `${noun} 처리 단계` })}
            stages={statuses}
            counts={status === "ready" ? counts : undefined}
            value={tab}
            onValueChange={q.setTab}
          >
            {status === "error" ? (
              <ListError
                title={f.text({ en: `Couldn't load ${other}`, ko: `${josa(noun, "을/를")} 불러오지 못했어요` })}
                description={f.text({
                  en: "The connection to the server was lost. Check your network and try again.",
                  ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요.",
                })}
                onRetry={onRetry}
              />
            ) : status === "ready" && !fetching && total === 0 ? (
              <VStack gap="md">
                {report}
                {narrowed ? (
                  <ListEmpty kind="no-results" query={filters.q} filtered={filters.ids.length > 0 || filters.from !== "" || filters.to !== ""} onClear={() => {
                    setDraft(emptyFilters);
                    search(emptyFilters);
                  }} />
                ) : (
                  <ListEmpty kind="first-use" title={stage.empty.title} description={stage.empty.description} action={undefined} />
                )}
              </VStack>
            ) : (
              <VStack gap="md">
                {report}
                {pending && !selected.length && <p role="status">{f.text({ en: "Moving the previous selection…", ko: "앞서 선택한 항목을 옮기고 있어요…" })}</p>}
                {selected.length > 0 && available.length > 0 && (
                  <BulkActions summary={pending ? f.text({ en: `Moving ${count(selected.length)}…`, ko: `${josa(count(selected.length), "을/를")} 옮기고 있어요…` }) : f.count(selected.length, selectedWords)}>
                    {available.map((move) => (
                      <Button key={move.id} data-bulk-move="" variant={move.tone === "danger" ? "danger" : "secondary"} size="sm" disabled={pending} focusableWhenDisabled onClick={() => start(move)}>
                        {move.label(selected.length)}
                      </Button>
                    ))}
                    <Button variant="ghost" size="sm" disabled={pending} onClick={() => { returnToRows(); select([]); }}>
                      {f.text({ en: "Clear selection", ko: "선택 해제" })}
                    </Button>
                  </BulkActions>
                )}
                <ResponsiveRecords
                  primaryKeys={cardKeys(content)}
                  label={tableLabel}
                  columns={columns}
                  rows={status === "loading" ? [] : rows}
                  getRowId={rowId}
                  selected={available.length > 0 ? selected : undefined}
                  selectionDisabled={pending}
                  onSelectedChange={available.length > 0 ? select : undefined}
                  sort={sort}
                  onSortChange={q.setSort}
                  loading={status === "loading" || fetching}
                  reserveRows={pageCount > 1 ? q.state.pageSize : undefined}
                  loadingRows={status === "loading" ? q.state.pageSize : undefined}
                  loadingLabel={loadingLabel}
                />
                {status === "ready" && pageCount > 1 && (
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
          </QueueTabs>
          <span role="status" className="sr-only">
            {status === "loading" || fetching ? loadingLabel : ""}
          </span>
        </>
      )}
      {asking?.reason && (
        <MoveReason
          open
          onOpenChange={(open) => !open && setAsking(null)}
          title={asking.reason.title(selected.length)}
          label={asking.reason.label}
          placeholder={asking.reason.placeholder}
          confirm={asking.label(selected.length)}
          tone={asking.tone}
          onConfirm={(reason) => run(asking, selected, reason)}
        />
      )}
    </PageShell>
  );
}
