import { useId } from "react";
import { CalendarDays, ChevronDown, GripVertical, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Draggable, DragHandle } from "@/components/ui/drag-drop";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { HStack, Stack } from "@/components/ui/stack";
import { formatDate } from "@/lib/format";
import { sample } from "@/lib/sample";
import type { Stage, Task } from "../content";

const move = () => sample({ en: "Move", ko: "이동" });
export const moveLabel = (id: string) => `${move()} ${id}`;
export const selectLabel = (id: string) => sample({ en: `Select ${id}`, ko: `${id} 선택` });
export const retryLabel = () => sample({ en: "Try again", ko: "다시 시도" });

interface TaskCardProps {
  task: Task;
  stages: readonly Stage[];
  list: boolean;
  previous?: string;
  next?: string | null;
  selected: boolean;
  busy: boolean;
  pending?: Stage;
  failed?: Stage;
  trigger: (node: HTMLElement | null) => void;
  onSelect: (checked: boolean) => void;
  onMove: (target: Stage, beforeId?: string) => void;
  onRetry: () => void;
}

export function TaskCard({ task, stages, list, previous, next, selected, busy, pending, failed, trigger, onSelect, onMove, onRetry }: TaskCardProps) {
  const title = useId();
  const help = useId();
  const index = stages.findIndex(stage => stage.id === task.stage);
  const sortable = previous !== undefined || next !== undefined;
  const movable = !task.readOnly && (stages.length > 1 || sortable);
  const Heading = list ? "h2" : "h3";

  const identity = (
    <HStack gap="xs" wrap>
      {!list && movable && <DragHandle><GripVertical size={16} className="text-fg-subtle" /></DragHandle>}
      <Checkbox size="lg" checked={selected} aria-label={selectLabel(task.id)} onCheckedChange={onSelect} />
      <span className="text-label-sm font-medium text-fg-subtle wrap-anywhere">{task.id}</span>
    </HStack>
  );
  const action = movable ? (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={trigger}
        disabled={busy}
        render={<Button variant="ghost" size="sm" focusableWhenDisabled />}
        aria-label={moveLabel(task.id)}
        aria-describedby={help}
        aria-keyshortcuts={sortable ? "Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown" : "Shift+ArrowLeft Shift+ArrowRight"}
        onKeyDownCapture={event => {
          if (!event.shiftKey || !event.key.startsWith("Arrow")) return;
          event.stopPropagation();
          if (busy || event.repeat) return;
          if (sortable && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
            event.preventDefault();
            const anchor = event.key === "ArrowUp" ? previous : next;
            if (anchor !== undefined) onMove(stages[index], anchor ?? undefined);
            return;
          }
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
          const adjacent = stages[index + ((event.key === "ArrowRight") !== rtl ? 1 : -1)];
          if (adjacent) onMove(adjacent);
        }}
      >
        {move()}
        <ChevronDown size={14} aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {stages.filter(stage => stage.id !== task.stage).map(stage => (
          <DropdownMenuItem key={stage.id} onClick={() => onMove(stage)}>
            <span className="wrap-anywhere">{stage.label}</span>
          </DropdownMenuItem>
        ))}
        {previous !== undefined && <DropdownMenuItem onClick={() => onMove(stages[index], previous)}>
          {sample({ en: "Move up", ko: "위로 이동" })}
        </DropdownMenuItem>}
        {next !== undefined && <DropdownMenuItem onClick={() => onMove(stages[index], next ?? undefined)}>
          {sample({ en: "Move down", ko: "아래로 이동" })}
        </DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  ) : (
    <HStack gap="2xs" wrap>
      <LockKeyhole size={14} aria-hidden />
      <span className="text-body-sm text-fg-subtle">{sample({ en: "Read only", ko: "읽기 전용" })}</span>
    </HStack>
  );
  const details = (
    <HStack gap="sm" wrap>
      {task.team && <span className="rounded-sm bg-surface-subtle px-xs py-3xs text-label-sm font-medium text-fg-subtle wrap-anywhere">{task.team}</span>}
      {task.due && (
        <HStack gap="2xs">
          <CalendarDays size={14} aria-hidden className="shrink-0" />
          <span className="text-body-sm text-fg-subtle">
            <span className="sr-only">{sample({ en: "Due", ko: "마감" })} </span>
            {formatDate(task.due, "short")}
          </span>
        </HStack>
      )}
    </HStack>
  );
  const heading = <Heading id={title} className="min-w-0 text-body-md font-semibold text-fg wrap-anywhere">{task.title}</Heading>;

  const card = (
    <article data-selected={selected || undefined} aria-labelledby={title}
      className="min-w-0 rounded-lg wrap-anywhere data-selected:outline-2 data-selected:outline-line-interactive" aria-busy={!!pending}>
      {movable && <span className="sr-only" id={help}>{sample({
        en: "Choose a stage or press Shift with the left or right arrow to move one stage.",
        ko: "단계를 선택하거나 Shift와 왼쪽 또는 오른쪽 방향키를 함께 눌러 한 단계 이동하세요.",
      })}{sortable && sample({ en: " Shift with up or down changes the order.", ko: " Shift와 위아래 방향키로 순서를 바꿀 수 있어요." })}</span>}
      {list ? (
        <HStack gap="md" wrap>
          {identity}
          <div className="min-w-0 grow basis-48">{heading}</div>
          <span className="text-body-sm font-medium text-fg">{stages[index]?.label}</span>
          {details}
          {action}
        </HStack>
      ) : (
        <Card variant="outlined">
          <HStack gap="xs" justify="between" wrap>{identity}{action}</HStack>
          <Stack gap="xs">{heading}{details}</Stack>
        </Card>
      )}
      {pending && <p className="mt-xs text-body-sm text-fg">{sample({
        en: `Moving to ${pending.label}…`, ko: `${pending.label} 단계로 이동 중…`,
      })}</p>}
      {failed && (
        <HStack gap="xs" wrap className="mt-xs">
          <p role="alert" className="text-body-sm text-danger-fg">{sample({
            en: `Couldn’t move ${task.id} to ${failed.label}. It’s still in ${stages[index]?.label}.`,
            ko: `${task.id} 작업을 ${failed.label} 단계로 옮기지 못했어요. 현재 ${stages[index]?.label} 단계에 있어요.`,
          })}</p>
          <Button variant="secondary" size="sm" onClick={onRetry}>{retryLabel()}</Button>
        </HStack>
      )}
    </article>
  );
  if (list) return card;
  const preview = (
    <div className="flex h-full flex-col justify-center gap-xs p-lg wrap-anywhere">
      <span className="text-label-sm font-medium text-fg-subtle">{task.id}</span>
      <span className="text-body-md font-semibold text-fg">{task.title}</span>
      {details}
    </div>
  );
  return <Draggable itemId={task.id} disabled={!movable} preview={preview}>{card}</Draggable>;
}
