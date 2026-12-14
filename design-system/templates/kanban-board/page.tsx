import { useId, useLayoutEffect, useRef, useState } from "react";
import { Columns3, List } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Grid } from "@/components/ui/grid";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageShell } from "@/components/ui/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { HStack, VStack } from "@/components/ui/stack";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatCompact, formatCount } from "@/lib/format";
import { sample } from "@/lib/sample";
import { content as example, listLabel, searchLabel, selectedLabel, type BoardContent, type Stage, type Task } from "./content";
import { TaskCard, retryLabel } from "./parts/TaskCard";

export interface TaskMove {
  id: string;
  from: string;
  to: string;
}

export interface KanbanBoardProps {
  content?: BoardContent;
  status?: "ready" | "loading" | "error";
  defaultView?: "board" | "list";
  onRetry?: () => void;
  /** Resolve when the destination is saved. Reject to leave the task in place and offer a retry. */
  onMove?: (change: TaskMove) => Promise<void>;
}

export function KanbanBoard({ content = example, defaultView = "board", status = "ready", onRetry, onMove }: KanbanBoardProps) {
  const { stages, tasks } = content;
  const [list, setList] = useState(defaultView === "list");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(new Set<string>());
  const [onlySelected, setOnlySelected] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const [drag, setDrag] = useState<{ id: string; over?: string }>();
  const [placements, setPlacements] = useState(new Map<string, { source: string; to: string }>());
  const [pending, setPending] = useState<TaskMove>();
  const [failed, setFailed] = useState<TaskMove>();
  const [announcement, setAnnouncement] = useState("");
  const busy = useRef(false);
  const revision = useRef(0);
  const buttons = useRef(new Map<string, HTMLElement>());
  const focusAfterMove = useRef<string | null>(null);

  const byId = new Map(tasks.map(task => [task.id, task]));
  const byStage = new Map(stages.map(stage => [stage.id, stage]));
  const invalid = byId.size !== tasks.length || byStage.size !== stages.length
    || byId.has("") || byStage.has("") || tasks.some(task => !byStage.has(task.stage));
  // Append successful moves in arrival order. Keep all other records in their original order.
  const currentPlacement = (task: Task) => {
    const placement = placements.get(task.id);
    return placement && task.stage === placement.source && byStage.has(placement.to);
  };
  const rows = tasks.filter(task => !currentPlacement(task));
  for (const [id, placement] of placements) {
    const task = byId.get(id);
    if (task && currentPlacement(task)) rows.push({ ...task, stage: placement.to });
  }
  const needle = query.trim().toLowerCase();
  const matched = rows.filter(task => (!onlySelected || selected.has(task.id))
    && [task.id, task.title, task.team].some(value => value?.toLowerCase().includes(needle)));
  const count = formatCount(matched.length, { en: { one: "task", other: "tasks" }, ko: { noun: "작업", counter: "개" } });
  const ready = status === "ready" && !invalid;
  const canFilter = ready && tasks.length > 0;

  // The server may replace or remove a task, revoke write access or retire a stage mid-move.
  // Ignore the old response even if access returns before the request completes.
  useLayoutEffect(() => {
    const obsolete = (move: TaskMove) => !ready || !byStage.has(move.to)
      || !rows.some(row => row.id === move.id && !row.readOnly && row.stage === move.from);
    if (failed && obsolete(failed)) setFailed(undefined);
    if (pending && obsolete(pending)) {
      revision.current++;
      busy.current = false;
      setPending(undefined);
      setAnnouncement("");
    }
    const stale = [...placements.keys()].filter(id => {
      const task = byId.get(id);
      return !task || !currentPlacement(task);
    });
    if (stale.length) {
      const next = new Map(placements);
      for (const id of stale) next.delete(id);
      setPlacements(next);
    }
  });

  useLayoutEffect(() => {
    const id = focusAfterMove.current;
    if (id !== null) {
      buttons.current.get(id)?.focus();
      focusAfterMove.current = null;
    }
  }, [placements, failed, pending]);

  async function move(task: Task, stage: Stage) {
    if (busy.current || task.readOnly || task.stage === stage.id || !ready) return;
    busy.current = true;
    const request = ++revision.current;
    const initiator = document.activeElement;
    const change = { id: task.id, from: task.stage, to: stage.id };
    setPending(change);
    setFailed(undefined);
    setAnnouncement(sample({ en: `Moving ${task.id} to ${stage.label}…`, ko: `${task.id} 작업을 ${stage.label} 단계로 이동 중…` }));
    try {
      if (onMove) await onMove(change);
      if (request !== revision.current) return;
      setPlacements(previous => {
        const next = new Map(previous);
        next.delete(task.id);
        return next.set(task.id, { source: byId.get(task.id)!.stage, to: stage.id });
      });
      setAnnouncement(sample({ en: `Moved ${task.id} to ${stage.label}.`, ko: `${task.id} 작업을 ${stage.label} 단계로 옮겼어요.` }));
    } catch {
      if (request === revision.current) {
        setFailed(change);
        setAnnouncement("");
      }
    } finally {
      if (request === revision.current) {
        busy.current = false;
        setPending(undefined);
        const active = document.activeElement;
        if (active === initiator || active === document.body || active === buttons.current.get(task.id)) {
          focusAfterMove.current = task.id;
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

  function item(task: Task) {
    return (
      <TaskCard key={task.id} task={task} stages={stages} list={list} dragging={drag?.id === task.id} selected={selected.has(task.id)} busy={!!pending}
        pending={pending?.id === task.id ? byStage.get(pending.to) : undefined}
        failed={failed?.id === task.id && failed.from === task.stage && !task.readOnly ? byStage.get(failed.to) : undefined}
        trigger={node => { if (node) buttons.current.set(task.id, node); else buttons.current.delete(task.id); }}
        onSelect={checked => select(task.id, checked)}
        onMove={stage => move(task, stage)}
        onDragStart={event => {
          if (list || task.readOnly || busy.current) return event.preventDefault();
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("application/x-pottery-task", "move");
          setDrag({ id: task.id });
        }}
        onDragEnd={() => setDrag(undefined)}
      />
    );
  }

  const dragged = drag && matched.find(task => task.id === drag.id);
  const width = stages.length < 2 ? 1 : stages.length === 2 ? 2 : stages.length === 4 ? 4 : 3;
  return (
    <PageShell title={content.title}
      description={<span role="status">{status === "loading" ? sample({ en: "Loading tasks…", ko: "작업을 불러오고 있어요…" }) : ready ? count : ""}
        <span className="sr-only">{announcement}</span>
      </span>}
      actions={canFilter && (
        <ToggleGroup required aria-label={sample({ en: "View", ko: "보기 방식" })} value={[list ? "list" : "board"]}
          onValueChange={next => setList(next[0] === "list")}>
          <ToggleGroupItem value="board"><Columns3 size={16} aria-hidden className="hidden md:block" />{sample({ en: "Board", ko: "보드" })}</ToggleGroupItem>
          <ToggleGroupItem value="list"><List size={16} aria-hidden className="hidden md:block" />{listLabel()}</ToggleGroupItem>
        </ToggleGroup>
      )}
      filters={canFilter && (
        <>
          <Label htmlFor={searchId}>{searchLabel()}</Label>
          <div className="min-w-0 grow basis-48 md:max-w-(--container-sm)">
            <Input ref={search} id={searchId} type="search" value={query} onChange={event => setQuery(event.target.value)} />
          </div>
          <Toggle pressed={onlySelected} onPressedChange={setOnlySelected}>{selectedLabel()}</Toggle>
        </>
      )}
    >
      {status === "loading" ? (
        <Grid columns={{ base: 1, md: 2, lg: 3 }} aria-busy>
          {[0, 1, 2].map(id => (
            <VStack gap="sm" key={id}>
              <Skeleton className="h-control-sm w-1/2" />
              <Skeleton className="h-(--spacing-3xl)" />
              <Skeleton className="h-(--spacing-3xl)" />
            </VStack>
          ))}
        </Grid>
      ) : status === "error" || invalid ? (
        <Alert tone="danger">
          <AlertTitle>{sample({ en: "Couldn’t load tasks", ko: "작업을 불러오지 못했어요" })}</AlertTitle>
          <AlertDescription>{status === "error"
            ? sample({ en: "Check your connection and try again.", ko: "연결 상태를 확인하고 다시 시도해 주세요." })
            : sample({ en: "Check for duplicate IDs and missing stages.", ko: "중복된 ID나 누락된 단계가 있는지 확인해 주세요." })}</AlertDescription>
          {onRetry && <Button variant="secondary" size="sm" className="mt-xs" onClick={onRetry}>{retryLabel()}</Button>}
        </Alert>
      ) : !tasks.length ? (
        <Empty headingLevel={2} title={sample({ en: "No tasks yet", ko: "아직 작업이 없어요" })} />
      ) : !matched.length ? (
        <Empty headingLevel={2} title={sample({ en: "No matching tasks", ko: "조건에 맞는 작업이 없어요" })}
          action={<Button variant="secondary" onClick={() => {
            setQuery("");
            setOnlySelected(false);
            search.current?.focus();
          }}>{sample({ en: "Show all tasks", ko: "전체 작업 보기" })}</Button>} />
      ) : list ? (
        <div className="divide-y divide-line-subtle">
          {matched.map(task => <div key={task.id} className="py-md">{item(task)}</div>)}
        </div>
      ) : (
        <Grid columns={{ base: 1, md: width === 1 ? 1 : 2, lg: width }} gap="md">
          {stages.map(stage => {
            const visible = matched.filter(task => task.stage === stage.id);
            const accepts = dragged && !dragged.readOnly && dragged.stage !== stage.id;
            return (
              <section key={stage.id} aria-label={stage.label} data-over={drag?.over === stage.id || undefined}
                className="@container min-w-0 rounded-lg data-over:outline-2 data-over:outline-focus"
                onDragOver={event => {
                  if (!accepts || busy.current) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (drag?.over !== stage.id) setDrag({ id: dragged.id, over: stage.id });
                }}
                onDragLeave={event => {
                  if (drag?.over === stage.id && !event.currentTarget.contains(event.relatedTarget as Node | null)) setDrag({ id: drag.id });
                }}
                onDrop={event => {
                  if (!accepts) return;
                  event.preventDefault();
                  setDrag(undefined);
                  void move(dragged, stage);
                }}>
                <div className="rounded-lg @min-[18rem]:bg-surface-subtle @min-[18rem]:p-sm">
                  <VStack gap="sm">
                    <HStack wrap gap="xs" className="mx-2xs mb-sm mt-2xs">
                      <h2 className="min-w-0 text-body-sm font-semibold text-fg wrap-anywhere">{stage.label}</h2>
                      <Badge tone={stage.tone}>{formatCompact(visible.length)}</Badge>
                    </HStack>
                    {visible.length ? visible.map(item) : (
                      <p className="rounded-md border border-dashed border-line-strong p-md text-center text-body-sm text-fg-subtle wrap-anywhere">
                        {sample({ en: "No tasks here", ko: "이 단계에 작업이 없어요" })}
                      </p>
                    )}
                  </VStack>
                </div>
              </section>
            );
          })}
        </Grid>
      )}
    </PageShell>
  );
}
