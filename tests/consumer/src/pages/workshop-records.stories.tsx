import { useRef, useState } from "react";
import { AILabel } from "@/components/ui/ai-label";
import { AIExplanation } from "@/components/ui/ai-label-explanation";
import { Button } from "@/components/ui/button";
import { Table, TableHead, TableHeader, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { tableModel, type TableMatchingSelection } from "@/components/ui/table-model";
import { matching } from "@/components/ui/table-matching";
import { selection } from "@/components/ui/table-selection";
import { editing } from "@/components/ui/table-editing";
import { Toolbar, ToolbarButton } from "@/components/ui/toolbar";
import { useBatchActions } from "@/components/ui/toolbar-batch";
import { Pagination } from "@/components/ui/pagination";
import { sample } from "@/lib/sample";

const t = (en: string, ko: string) => sample({ en, ko });
const layout = "grid min-w-0 gap-sm wrap-anywhere";
const actions = "flex flex-wrap items-center gap-xs";
export default { title: "Pages/Workshop records", component: Table };

type Scope = "cell" | "column" | "row" | "table";
function Attribution({ scope }: { scope: Scope }) {
  const [reverse, sort] = useState(false);
  const [picked, select] = useState<string>();
  const names = [t("Clay", "도예"), t("Drawing", "드로잉")];
  const title = t("Workshop schedule", "워크숍 일정");
  const summary = t("Summary", "요약");
  const origin = (name: string, edited = false) => <AIExplanation
    trigger={<><AILabel stage={edited ? "edited" : "generated"} /><span className="sr-only"> · {name}</span></>}
    title={name} sources={t("Source · Registration notes", "출처 · 신청 메모")}
    guidance={edited ? t("Time corrected by the organizer.", "주최자가 시간을 수정했습니다.") :
      t("Check times before publishing.", "게시 전에 시간을 확인하세요.")} />;
  return <div className={layout}>
    {scope === "table" && <div className={actions}>{title}{origin(title)}</div>}
    <Table aria-label={title}>
      <TableHeader><TableRow>
        <TableHead aria-sort={reverse ? "descending" : "ascending"}>
          <Button size="sm" variant="text" onClick={() => sort(!reverse)}>{t("Workshop", "워크숍")}</Button>
        </TableHead>
        <TableHead><div className={actions}>{summary}{scope === "column" && origin(summary)}</div></TableHead>
      </TableRow></TableHeader>
      <TableBody>{(reverse ? [1, 0] : [0, 1]).map(i => <TableRow key={i}>
        <TableCell><div className={actions}>
          <Button size="sm" variant="ghost" aria-pressed={picked === names[i]} onClick={() => select(names[i])}>{names[i]}</Button>
          {scope === "row" && i === 0 && origin(names[i])}
        </div></TableCell>
        <TableCell><div className={actions}>{i ? "15:00" : "14:00"}
          {scope === "cell" && origin(names[i] + " · " + summary, i === 0)}
        </div></TableCell>
      </TableRow>)}</TableBody>
    </Table>
  </div>;
}
export const CellSources = { render: () => <Attribution scope="cell" /> };
export const ColumnSource = { render: () => <Attribution scope="column" /> };
export const RowSource = { render: () => <Attribution scope="row" /> };
export const TableSource = { render: () => <Attribution scope="table" /> };

function Records() {
  const [open, filter] = useState(false);
  const queryKey = open ? "open" : "all";
  const [page, go] = useState(1);
  const [ids, select] = useState<string[]>([]);
  const [all, match] = useState<TableMatchingSelection>();
  const [locked, lock] = useState(false);
  const [message, report] = useState("");
  const first = useRef<HTMLButtonElement>(null);
  const retry = useRef(false);
  const reply = useRef<(() => void) | null>(null);
  const batch = useBatchActions(queryKey, ids, select);
  // Only the current page and the result count are available to this client.
  const rows = (page === 1 ? ["A", "B"] : ["C", "D"]).map(id => ({ id }));
  const total = open ? 2 : 4;
  const count = all ? total - all.excluded.length : ids.length;
  function clear() {
    match(undefined);
    batch.clear();
    report("");
  }
  async function save() {
    if (all) {
      report(t("Query sent", "요청한 조건") + " · " + all.queryKey + " · " +
        t("Excluded", "제외") + " " + (all.excluded.join(", ") || "—"));
      match(undefined);
      first.current?.focus();
      return;
    }
    await batch.run(async snapshot => {
      await new Promise<void>(resolve => { reply.current = resolve; });
      const failed = !retry.current && snapshot.includes("B");
      retry.current = failed;
      report(failed ? t("B failed. Retry saving.", "B 저장 실패. 다시 저장하세요.") : t("Saved", "저장됨"));
      return failed ? ["B"] : [];
    });
  }
  return <div className={layout}>
    <div className={actions}>
      <Button ref={first} size="sm" disabled={batch.pending} onClick={() => {
        clear(); filter(!open); go(1); retry.current = false;
      }}>{open ? t("All sessions", "모든 수업") : t("Open sessions", "모집 중인 수업")}</Button>
      <Button size="sm" variant="secondary" disabled={batch.pending} onClick={() => {
        select([]); match({ queryKey, excluded: locked ? ["A"] : [] }); report("");
      }}>{t("Select all results", "검색 결과 모두 선택")}</Button>
      <Button size="sm" variant="secondary" disabled={batch.pending} onClick={() => {
        lock(!locked);
        if (!locked) {
          select(ids.filter(id => id !== "A"));
          if (all) match({ ...all, excluded: [...new Set([...all.excluded, "A"])] });
        }
      }}>{locked ? t("Unlock A", "A 잠금 해제") : t("Lock A", "A 잠금")}</Button>
    </div>
    {(count > 0 || batch.pending) && <Toolbar aria-label={t("Selection", "선택 항목")}>
      <ToolbarButton disabled={batch.pending} onClick={save}>{t("Save", "저장")}</ToolbarButton>
      <ToolbarButton disabled={batch.pending} onClick={() => { clear(); first.current?.focus(); }}>{t("Cancel", "취소")}</ToolbarButton>
    </Toolbar>}
    {batch.pending && <Button size="sm" onClick={() => {
      reply.current?.();
      reply.current = null;
      requestAnimationFrame(() => first.current?.focus());
    }}>{t("Simulate response", "응답 받기")}</Button>}
    <div role="status">{count}{t(" selected", "건 선택")} {message}</div>
    <Table aria-label={t("Sessions", "수업")} model={tableModel({
      rows, getRowId: row => row.id,
      selection: selection<{ id: string }>({ value: ids, onChange: select, canSelect: row => !(locked && row.id === "A"),
        matching: matching({ queryKey, value: all, onChange: match }) }),
      columns: [{ key: "id", header: t("Session", "수업"), cell: row => row.id },
        { key: "action", header: t("Action", "작업"), cell: row =>
          <Button size="sm" variant="text" disabled={!!count || batch.pending || (locked && row.id === "A")}
            onClick={() => report(t("Saved ", "저장됨 ") + row.id)}>{t("Save ", "저장 ") + row.id}</Button> }],
    })} />
    <Pagination page={page} pageCount={total / 2} visiblePages={0} onPageChange={go} />
  </div>;
}
export const BatchPages = { render: () => <Records /> };

function EditSession() {
  const [name, rename] = useState(t("Clay", "도예"));
  const [visible, show] = useState(true);
  const [allowed, allow] = useState(true);
  const [result, report] = useState("");
  const [pending, setPending] = useState(false);
  const [conflict, setConflict] = useState(false);
  const visibility = useRef<HTMLButtonElement>(null);
  const response = useRef<HTMLDivElement>(null);
  const request = useRef<{ value: string; resolve: () => void; reject: () => void } | null>(null);
  function respond(outcome: "save" | "reject" | "conflict" | "revoke") {
    const job = request.current;
    if (!job) return;
    request.current = null;
    response.current?.focus();
    setPending(false);
    if (outcome === "reject") {
      report(t("Name rejected. Choose another name.", "사용할 수 없는 이름입니다. 다른 이름을 입력하세요."));
      job.reject();
      return;
    }
    if (outcome === "conflict") {
      setConflict(true);
      rename(t("Clay studio", "도예 공방"));
      report(t("Version changed. Cancel to see the latest name.", "버전이 변경됐습니다. 취소하면 최신 이름을 볼 수 있습니다."));
      job.reject();
      return;
    }
    if (outcome === "revoke") {
      allow(false);
      report(t("Edit access removed. Changes were not saved.", "편집 권한이 해제돼 저장하지 않았습니다."));
      job.reject();
      return;
    }
    const normalized = job.value.trim().replace(/\s+/g, " ");
    rename(normalized);
    report(t("Saved · ", "저장됨 · ") + normalized);
    job.resolve();
  }
  return <div className={layout}>
    <div className={actions}>
      <Button ref={visibility} size="sm" onClick={() => show(!visible)}>{visible ? t("Hide row", "행 숨기기") : t("Show row", "행 표시")}</Button>
      {!allowed && <Button size="sm" onClick={() => {
        allow(true);
        report(t("Edit access restored", "편집 권한이 복구됐습니다."));
        visibility.current?.focus();
      }}>{t("Restore access", "권한 복구")}</Button>}
    </div>
    {/* Revoking access invalidates the draft cache, including currently hidden cells. */}
    <Table key={allowed ? "editor" : "viewer"} aria-label={t("Workshop", "워크숍")} model={tableModel({
      rows: visible ? [{ id: "A", name }] : [], getRowId: row => row.id, editing: editing(),
      columns: [{ key: "name", header: t("Title", "제목"), cell: row => row.name,
        edit: {
          canEdit: () => allowed, value: row => row.name,
          validate: value => conflict ? t("Cancel and review the latest version.", "취소 후 최신 버전을 확인하세요.") :
            value.trim() ? undefined : t("Enter a title.", "제목을 입력하세요."),
          onCancel: () => { setConflict(false); report(t("Edit cancelled", "수정 취소")); },
          save: (_, value) => new Promise<void>((resolve, reject) => {
            request.current = { value, resolve, reject };
            setPending(true);
            report(t("Saving", "저장 중"));
          }),
        } }],
    })} />
    <div ref={response} tabIndex={-1} role="status" className="focus-visible:outline-2 focus-visible:outline-focus">{result}</div>
    {pending && <fieldset className={actions}>
      <legend>{t("Simulate a server response", "서버 응답 예시")}</legend>
      <Button size="sm" onClick={() => respond("save")}>{t("Normalize", "공백 정리 후 저장")}</Button>
      <Button size="sm" onClick={() => respond("reject")}>{t("Reject", "거부")}</Button>
      <Button size="sm" onClick={() => respond("conflict")}>{t("Version conflict", "버전 충돌")}</Button>
      <Button size="sm" onClick={() => respond("revoke")}>{t("Revoke access", "권한 해제")}</Button>
    </fieldset>}
  </div>;
}
export const InlineSave = { render: () => <EditSession /> };
