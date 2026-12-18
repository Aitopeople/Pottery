import { useId, useLayoutEffect, useRef, useState, type FocusEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageShell } from "@/components/ui/page-shell";
import { Stack } from "@/components/ui/stack";
import { formatCount } from "@/lib/format";
import { sample } from "@/lib/sample";
import { isComposing } from "@/lib/utils";
import { GroupedRecords, useGroupVisibility } from "./GroupedRecords";

type Entry = { id: string; project: string; owner: string; minutes: number; revision: number; readOnly?: boolean };
type Answer = { status: "saved" | "conflict"; row: Entry } | { status: "forbidden" };
export type SaveTime = (entry: Entry) => Promise<Answer>;

const entries: Entry[] = [
  { id: "A-01", project: "A", owner: "Studio", minutes: 30, revision: 1 },
  { id: "A-02", project: "A", owner: "Design", minutes: 45, revision: 1 },
  { id: "B-01", project: "B", owner: "Research", minutes: 60, revision: 1, readOnly: true },
];
const saveLocal: SaveTime = async row => ({ status: "saved", row: { ...row, revision: row.revision + 1 } });
const duration = (minutes: number) => formatCount(minutes, { en: { one: "min", other: "min" }, ko: { noun: "", counter: "분" } }).trim();
const projectName = (key: string) => sample({ en: `Project ${key}`, ko: `프로젝트 ${key}` });

// WebKit can leave focus outside the viewport when the permission notice opens or closes.
function revealFocus(event: FocusEvent<HTMLElement>) {
  event.target.scrollIntoView?.({ block: "nearest", inline: "nearest" });
}

export function TimeSheet({ save = saveLocal }: { save?: SaveTime }) {
  const visibility = useGroupVisibility();
  const [rows, setRows] = useState(entries);
  const [project, setProject] = useState("");
  const [editing, setEditing] = useState("");
  const [message, setMessage] = useState("");
  const restore = useRef("");
  const targets = useRef(new Map<string, HTMLElement>());
  const matched = rows.filter(row => !project || row.project === project);
  useLayoutEffect(() => {
    if (restore.current) targets.current.get(restore.current)?.focus();
    restore.current = "";
  }, [editing]);

  function finish(id: string, notice: string) {
    restore.current = id;
    setMessage(notice);
    setEditing("");
  }

  const filters = (
    <Stack direction="row" wrap gap="xs">
      {["", "A", "B"].map(key => (
        <Button key={key} variant="ghost" aria-pressed={key === project} disabled={!!editing}
          onClick={() => { setProject(key); setMessage(""); }}>
          {key ? projectName(key) : sample({ en: "All projects", ko: "전체 프로젝트" })}
        </Button>
      ))}
    </Stack>
  );
  return (
    <PageShell scrollbarGutter="stable" title={sample({ en: "Time sheet", ko: "작업 시간표" })} filters={filters}>
      <p role="status" className="empty:sr-only">{message}</p>
      <GroupedRecords visibility={visibility} matched={matched} group={row => row.project} label={projectName}
        value={row => row.minutes} format={duration} locked={!!editing}>
        {row => {
          const target = (node: HTMLElement | null) => {
            if (node) targets.current.set(row.id, node);
            else targets.current.delete(row.id);
          };
          if (editing === row.id) return (
            <TimeEditor row={row} save={save}
              replace={updated => setRows(list => list.map(item => item.id === row.id ? updated : item))}
              finish={notice => finish(row.id, notice)} />
          );
          return (
            <Stack direction="row" align="center" wrap gap="sm">
              <strong>{row.id}</strong>
              <span className="min-w-0 grow">{row.owner}</span>
              <span>{duration(row.minutes)}</span>
              {row.readOnly ? (
                <span ref={target} tabIndex={-1} onFocus={revealFocus} className="scroll-my-xs focus-visible:outline-2 focus-visible:outline-focus">
                  {sample({ en: "Read only", ko: "읽기 전용" })}
                </span>
              ) : (
                <Button ref={target} variant="secondary" size="sm" disabled={!!editing}
                  aria-label={sample({ en: `Edit ${row.id}`, ko: `${row.id} 수정` })}
                  onClick={() => { setMessage(""); setEditing(row.id); }}>
                  {sample({ en: "Edit", ko: "수정" })}
                </Button>
              )}
            </Stack>
          );
        }}
      </GroupedRecords>
    </PageShell>
  );
}

interface EditorProps {
  row: Entry;
  save: SaveTime;
  replace: (entry: Entry) => void;
  finish: (notice: string) => void;
}

function TimeEditor({ row, save, replace, finish }: EditorProps) {
  const [minutes, setMinutes] = useState(String(row.minutes));
  const [owner, setOwner] = useState(row.owner);
  const [invalid, setInvalid] = useState<"minutes" | "owner" | null>(null);
  const [state, setState] = useState<"idle" | "pending" | "failed" | "conflict">("idle");
  const pending = state === "pending";
  const readOnly = pending || !!row.readOnly;
  const busy = useRef(false);
  const minutesField = useRef<HTMLInputElement>(null);
  const ownerField = useRef<HTMLInputElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const errorId = useId();
  useLayoutEffect(() => {
    if (row.readOnly || state === "failed" || state === "conflict") feedback.current?.focus();
  }, [row.readOnly, state]);
  const cancel = () => { if (!busy.current) finish(""); };

  async function submit() {
    if (busy.current || row.readOnly) return;
    if (!/^\d+$/.test(minutes) || Number(minutes) > 1440) {
      setInvalid("minutes");
      minutesField.current?.focus();
      return;
    }
    if (!owner.trim()) {
      setInvalid("owner");
      ownerField.current?.focus();
      return;
    }
    setInvalid(null);
    busy.current = true;
    setState("pending");
    try {
      // Send the latest revision with the draft. A conflict updates committed totals but keeps both inputs.
      const answer = await save({ ...row, owner: owner.trim(), minutes: Number(minutes) });
      if (answer.status === "forbidden") {
        replace({ ...row, readOnly: true });
        setState("idle");
      } else if (answer.row.id !== row.id) {
        setState("failed");
      } else {
        replace(answer.row);
        if (answer.status === "saved") finish(sample({ en: "Changes saved.", ko: "변경 사항을 저장했어요." }));
        else setState("conflict");
      }
    } catch {
      setState("failed");
    } finally {
      busy.current = false;
    }
  }

  const notice = row.readOnly
    ? sample({ en: "You no longer have permission to edit this entry. Your changes weren’t saved. Copy your edits before closing.",
      ko: "수정 권한이 없어 저장하지 못했어요. 닫기 전에 입력한 내용을 복사해 주세요." })
    : state === "failed"
      ? sample({ en: "Couldn’t save. Your edits are still here.", ko: "저장하지 못했어요. 입력한 내용은 그대로예요." })
      : state === "conflict"
        ? sample({ en: `Latest: ${row.owner} · ${duration(row.minutes)}. Compare with your edits below.`,
          ko: `최신 값(${row.owner} · ${duration(row.minutes)})과 아래 입력을 비교해 주세요.` })
        : null;

  return (
    <form className="@container" aria-label={row.id} aria-busy={pending} onSubmit={event => { event.preventDefault(); void submit(); }}
      onFocusCapture={row.readOnly ? revealFocus : undefined}
      onKeyDown={event => { if (event.key === "Escape" && !isComposing(event)) cancel(); }}>
      <Stack gap="sm">
        {invalid && <p id={errorId} role="alert" className="text-danger-fg">{invalid === "minutes"
          ? sample({ en: "Enter whole minutes from 0 to 1440.", ko: "0부터 1440까지 정수로 입력해 주세요." })
          : sample({ en: "Enter an assignee.", ko: "담당자를 입력해 주세요." })}</p>}
        {notice && <p ref={feedback} tabIndex={-1} role="alert" className="scroll-my-xs focus-visible:outline-2 focus-visible:outline-focus">{notice}</p>}
        <Stack className="@md:flex-row @md:items-end" gap="sm">
          <strong className="@md:self-center">{row.id}</strong>
          <label className="min-w-0 flex-1">
            {sample({ en: "Minutes", ko: "작업 시간(분)" })}
            <Input ref={minutesField} className="scroll-my-xs" autoFocus inputMode="numeric" readOnly={readOnly} value={minutes}
              aria-invalid={invalid === "minutes"} aria-describedby={invalid === "minutes" ? errorId : undefined}
              onChange={event => { setMinutes(event.target.value); setInvalid(null); }} />
          </label>
          <label className="min-w-0 flex-1">
            {sample({ en: "Assignee", ko: "담당자" })}
            <Input ref={ownerField} className="scroll-my-xs" value={owner} readOnly={readOnly} aria-invalid={invalid === "owner"}
              aria-describedby={invalid === "owner" ? errorId : undefined}
              onChange={event => { setOwner(event.target.value); setInvalid(null); }} />
          </label>
          <Stack direction="row" wrap gap="xs" className="@md:max-w-(--container-sm)">
            {!row.readOnly && <Button type="submit" disabled={pending} focusableWhenDisabled>{pending
              ? sample({ en: "Saving…", ko: "저장 중…" })
              : state === "conflict" ? sample({ en: "Save my edits", ko: "내 입력 저장" })
              : state === "failed" ? sample({ en: "Retry", ko: "다시 시도" }) : sample({ en: "Save", ko: "저장" })}</Button>}
            <Button type="button" variant="secondary" className="scroll-my-xs" onClick={cancel} disabled={pending}>{row.readOnly
              ? sample({ en: "Close", ko: "닫기" })
              : state === "conflict"
                ? sample({ en: "Keep latest", ko: "최신 값 유지" }) : sample({ en: "Cancel", ko: "취소" })}</Button>
          </Stack>
        </Stack>
      </Stack>
    </form>
  );
}
