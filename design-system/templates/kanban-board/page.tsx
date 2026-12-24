import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Columns3, List } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DragDrop, Sortable } from "@/components/ui/drag-drop";
import { Empty } from "@/components/ui/empty";
import { Grid } from "@/components/ui/grid";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { HStack } from "@/components/ui/stack";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { contentIn, listLabel, searchLabel, selectedLabel, type BoardContent, type Stage, type Task } from "./content";
import { TaskCard, retryLabel } from "./parts/TaskCard";

export interface TaskMove {
  id: string;
  from: string;
  to: string;
  /** Insert before this ID, or append when absent. Reordering keeps from and to equal. */
  beforeId?: string;
}

export interface KanbanBoardProps {
  content?: BoardContent;
  status?: "ready" | "loading" | "error";
  defaultView?: "board" | "list";
  onRetry?: () => void;
  /** Resolve when the destination is saved. Reject to leave the task in place and offer a retry. */
  onMove?: (change: TaskMove) => Promise<void>;
}

export function KanbanBoard({ content: given, defaultView = "board", status = "ready", onRetry, onMove }: KanbanBoardProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const { stages, tasks } = content;
  const [list, setList] = useState(defaultView === "list");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(new Set<string>());
  const [onlySelected, setOnlySelected] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const [layout, setLayout] = useState<{ base: string; order: { id: string; stage: string }[] }>();
  const [pending, setPending] = useState<TaskMove & { base: string }>();
  const [failed, setFailed] = useState<TaskMove & { base: string }>();
  const [announcement, setAnnouncement] = useState("");
  const busy = useRef(false);
  const revision = useRef(0);
  const buttons = useRef(new Map<string, HTMLElement>());
  const focusAfterMove = useRef<{ id: string; pointer: boolean } | null>(null);

  const byId = useMemo(() => new Map(tasks.map(task => [task.id, task])), [tasks]);
  const byStage = new Map(stages.map(stage => [stage.id, stage]));
  const invalid = byId.size !== tasks.length || byStage.size !== stages.length
    || byId.has("") || byStage.has("") || tasks.some(task => !byStage.has(task.stage));
  // Accept a new server order atomically. A title or permission edit keeps the local order.
  const base = JSON.stringify([stages.map(stage => stage.id), tasks.map(task => [task.id, task.stage])]);
  // A task that stayed in its stage keeps its object, so its card does not render again.
  const rows = useMemo(() => layout?.base === base
    ? layout.order.map(({ id, stage }) => {
      const task = byId.get(id)!;
      return task.stage === stage ? task : { ...task, stage };
    })
    : tasks, [layout, base, byId, tasks]);
  const needle = query.trim().toLowerCase();
  const matched = rows.filter(task => (!onlySelected || selected.has(task.id))
    && [task.id, task.title, task.team].some(value => value?.toLowerCase().includes(needle)));
  const count = f.count(matched.length, { en: { one: "task", other: "tasks" }, ko: { noun: "작업", counter: "개" } });
  const ready = status === "ready" && !invalid;
  const loading = status === "loading";
  const canFilter = loading || (ready && tasks.length > 0);

  // The server may replace or remove a task, revoke write access or retire a stage mid-move.
  // Ignore the old response even if access returns before the request completes.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- checked after every render; each branch clears what it tests
  useLayoutEffect(() => {
    const obsolete = (move: TaskMove) => !ready || !byStage.has(move.to)
      || (move.beforeId !== undefined && !rows.some(row => row.id === move.beforeId && row.stage === move.to))
      || !rows.some(row => row.id === move.id && !row.readOnly && row.stage === move.from);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the state and the request refs have to be retired together
    if (failed && (failed.base !== base || obsolete(failed))) setFailed(undefined);
    if (pending && (pending.base !== base || obsolete(pending))) {
      revision.current++;
      busy.current = false;
      setPending(undefined);
      setAnnouncement("");
    }
    if (layout && layout.base !== base) setLayout(undefined);
  });

  useLayoutEffect(() => {
    const focus = focusAfterMove.current;
    if (focus) {
      buttons.current.get(focus.id)?.focus({ preventScroll: focus.pointer && !failed });
      focusAfterMove.current = null;
    }
  }, [layout, failed, pending]);

  async function move(task: Task, stage: Stage, beforeId?: string, pointer = false) {
    if (busy.current || task.readOnly || !ready || beforeId === task.id) return;
    const peers = rows.filter(row => row.stage === stage.id);
    if (beforeId !== undefined && !peers.some(row => row.id === beforeId)) return;
    if (task.stage === stage.id && peers[peers.findIndex(row => row.id === task.id) + 1]?.id === beforeId) return;
    busy.current = true;
    const request = ++revision.current;
    const initiator = document.activeElement;
    const change: TaskMove = { id: task.id, from: task.stage, to: stage.id };
    if (beforeId !== undefined) change.beforeId = beforeId;
    setPending({ ...change, base });
    setFailed(undefined);
    setAnnouncement(f.text({ en: `Moving ${task.id} to ${stage.label}…`, ko: `${task.id} 작업을 ${stage.label} 단계로 이동 중…` }));
    try {
      if (onMove) await onMove(change);
      if (request !== revision.current) return;
      const order = rows.filter(row => row.id !== task.id).map(({ id, stage }) => ({ id, stage }));
      const index = beforeId === undefined ? order.length : order.findIndex(row => row.id === beforeId);
      order.splice(index, 0, { id: task.id, stage: stage.id });
      setLayout({ base, order });
      const position = order.slice(0, index).filter(row => row.stage === stage.id).length + 1;
      setAnnouncement(task.stage === stage.id
        ? f.text({ en: `Moved ${task.id} to position ${position}.`, ko: `${task.id} 작업을 ${position}번째로 옮겼어요.` })
        : f.text({ en: `Moved ${task.id} to ${stage.label}.`, ko: `${task.id} 작업을 ${stage.label} 단계로 옮겼어요.` }));
    } catch {
      if (request === revision.current) {
        setFailed({ ...change, base });
        setAnnouncement("");
      }
    } finally {
      if (request === revision.current) {
        busy.current = false;
        setPending(undefined);
        const active = document.activeElement;
        if (active === initiator || active === document.body || active === buttons.current.get(task.id)) {
          focusAfterMove.current = { id: task.id, pointer };
        }
      }
    }
  }

  function select(id: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    setSelected(next);
    if (onlySelected && !checked) search.current?.focus();
  }

  function retryMove() {
    const task = failed && rows.find(row => row.id === failed.id && row.stage === failed.from);
    const stage = failed && byStage.get(failed.to);
    if (task && stage) {
      if (!matched.includes(task)) search.current?.focus();
      void move(task, stage, failed?.beforeId);
    }
  }

  // The cards get functions that never change and call the latest ones.
  const latest = useRef({ move, select, retryMove });
  useLayoutEffect(() => { latest.current = { move, select, retryMove }; });
  const registerTrigger = useCallback((id: string, node: HTMLElement | null) => {
    if (node) buttons.current.set(id, node);
    else buttons.current.delete(id);
  }, []);
  const selectTask = useCallback((id: string, checked: boolean) => latest.current.select(id, checked), []);
  const moveTask = useCallback((task: Task, stage: Stage, beforeId?: string) => void latest.current.move(task, stage, beforeId), []);
  const retryTask = useCallback(() => latest.current.retryMove(), []);

  function item(task: Task, siblings?: readonly Task[], index = 0) {
    return (
      <TaskCard key={task.id} task={task} stages={stages} list={list}
        previous={siblings?.[index - 1]?.id} next={siblings?.[index + 1] ? siblings[index + 2]?.id ?? null : undefined}
        selected={selected.has(task.id)} busy={!!pending}
        pending={pending?.id === task.id ? byStage.get(pending.to) : undefined}
        failed={failed?.id === task.id && failed.from === task.stage && !task.readOnly ? byStage.get(failed.to) : undefined}
        trigger={registerTrigger}
        onSelect={selectTask}
        onMove={moveTask}
        onRetry={retryTask}
      />
    );
  }

  const width = stages.length < 2 ? 1 : stages.length === 2 ? 2 : stages.length === 4 ? 4 : 3;
  const columns = { base: 1, md: width === 4 ? 2 : width, lg: width } as const;
  return (
    <PageShell scrollbarGutter="stable" title={content.title}
      description={<span role="status">{status === "loading" ? f.text({ en: "Loading tasks…", ko: "작업을 불러오고 있어요…" }) : ready ? count : ""}
        <span className="sr-only">{announcement}</span>
      </span>}
      actions={canFilter && (
        <ToggleGroup required disabled={loading} aria-label={f.text({ en: "View", ko: "보기 방식" })} value={[list ? "list" : "board"]}
          onValueChange={next => setList(next[0] === "list")}>
          <ToggleGroupItem value="board"><Columns3 size={16} aria-hidden className="hidden md:block" />{f.text({ en: "Board", ko: "보드" })}</ToggleGroupItem>
          <ToggleGroupItem value="list"><List size={16} aria-hidden className="hidden md:block" />{listLabel(f)}</ToggleGroupItem>
        </ToggleGroup>
      )}
      filters={canFilter && (
        <>
          <Label htmlFor={searchId}>{searchLabel(f)}</Label>
          <div className="min-w-0 grow basis-[12rem] md:max-w-(--container-sm)">
            <Input disabled={loading} ref={search} id={searchId} type="search" value={query} onChange={event => setQuery(event.target.value)} />
          </div>
          <Toggle disabled={loading} pressed={onlySelected} onPressedChange={setOnlySelected}>{selectedLabel(f)}</Toggle>
        </>
      )}
    >
      {ready && failed && !matched.some(task => task.id === failed.id) && (
        <Alert tone="danger">
          <AlertTitle>{f.text({ en: `Couldn’t move ${failed.id}.`, ko: `${failed.id} 작업을 옮기지 못했어요.` })}</AlertTitle>
          <Button variant="secondary" size="sm" onClick={retryMove}>{retryLabel(f)}</Button>
        </Alert>
      )}
      {status === "loading" ? (
        <Grid columns={list ? 1 : columns} gap="md" aria-busy>
          {Array.from({ length: Math.max(1, stages.length) }, (_, index) => (
            <div className="@container min-w-0" key={index}>
              <div className={list ? "flex flex-col gap-sm" : "flex flex-col gap-sm rounded-lg @min-[18rem]:bg-surface-subtle @min-[18rem]:p-sm"}>
                {!list && <Skeleton line="body-sm" className="mx-2xs mb-sm mt-2xs w-1/2" />}
                <Skeleton className="h-(--spacing-3xl)" />
                {!list && <Skeleton className="h-(--spacing-3xl)" />}
              </div>
            </div>
          ))}
        </Grid>
      ) : status === "error" || invalid ? (
        <Alert tone="danger">
          <AlertTitle>{f.text({ en: "Couldn’t load tasks", ko: "작업을 불러오지 못했어요" })}</AlertTitle>
          <AlertDescription>{status === "error"
            ? f.text({ en: "Check your connection and try again.", ko: "연결 상태를 확인하고 다시 시도해 주세요." })
            : f.text({ en: "Check for duplicate IDs and missing stages.", ko: "중복된 ID나 누락된 단계가 있는지 확인해 주세요." })}</AlertDescription>
          {onRetry && <Button variant="secondary" size="sm" className="mt-xs" onClick={onRetry}>{retryLabel(f)}</Button>}
        </Alert>
      ) : !tasks.length ? (
        <Empty headingLevel={2} title={f.text({ en: "No tasks yet", ko: "아직 작업이 없어요" })} />
      ) : !matched.length ? (
        <Empty headingLevel={2} title={f.text({ en: "No matching tasks", ko: "조건에 맞는 작업이 없어요" })}
          action={<Button variant="secondary" onClick={() => {
            setQuery("");
            setOnlySelected(false);
            search.current?.focus();
          }}>{f.text({ en: "Show all tasks", ko: "전체 작업 보기" })}</Button>} />
      ) : list ? (
        <div className="divide-y divide-line-subtle">
          {matched.map(task => <div key={task.id} className="py-md">{item(task)}</div>)}
        </div>
      ) : (
        <DragDrop disabled={!!pending} onMove={({ id, from, to, beforeId }) => {
          const task = matched.find(row => row.id === id && row.stage === from);
          const stage = byStage.get(to);
          if (task && stage) void move(task, stage, beforeId ?? undefined, true);
        }}>
          <Grid columns={columns} gap="md" className="items-start">
            {stages.map(stage => {
              const visible = matched.filter(task => task.stage === stage.id);
              return (
                <section key={stage.id} aria-label={stage.label} className="@container min-w-0">
                  <Sortable zoneId={stage.id}>
                    <div className="flex flex-col gap-sm rounded-lg @min-[18rem]:bg-surface-subtle @min-[18rem]:p-sm">
                      <HStack wrap gap="xs" className="mx-2xs mb-sm mt-2xs">
                        <h2 className="min-w-0 text-body-sm font-semibold text-fg wrap-anywhere">{stage.label}</h2>
                        <Badge tone={stage.tone}>{f.compact(visible.length)}</Badge>
                      </HStack>
                      {visible.length ? visible.map((task, i) => item(task, visible, i)) : (
                        <p className="rounded-md border border-dashed border-line-strong p-md text-center text-body-sm text-fg-subtle wrap-anywhere">
                          {f.text({ en: "No tasks here", ko: "이 단계에 작업이 없어요" })}
                        </p>
                      )}
                    </div>
                  </Sortable>
                </section>
              );
            })}
          </Grid>
        </DragDrop>
      )}
    </PageShell>
  );
}
