import * as React from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const text = { en: { more: "More" }, ko: { more: "더 보기" } };

export interface OverflowAction {
  id: string;
  label: string;
  disabled?: boolean;
  onSelect: () => void;
  /** Larger values stay visible first. Display order remains the caller's. */
  priority?: number;
}

export interface OverflowProps {
  /** Accessible name of this set of peer actions. */
  label: string;
  actions: readonly OverflowAction[];
  moreLabel?: string;
  className?: string;
}

/** Keep a prefix in caller order. Reserve the trigger only when at least one action does not fit. */
function visibleCount(widths: number[], width: number, gap: number, more: number) {
  const total = widths.reduce((sum, value) => sum + value, 0) + Math.max(0, widths.length - 1) * gap;
  if (total <= width) return widths.length;
  let used = more;
  let count = 0;
  for (const w of widths) {
    if (used + gap + w > width) break;
    used += gap + w;
    count++;
  }
  return count;
}

/** Text actions in a constrained space. Wrap as a fallback when measurement is unavailable. */
export function Overflow({ label, actions, moreLabel: more, className }: OverflowProps) {
  const moreLabel = useLabels(text, { more }).more;
  const [hidden, setHidden] = React.useState<string[]>([]);
  const [open, setOpen] = React.useState(false);
  const row = React.useRef<HTMLDivElement>(null);
  const line = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const restore = React.useRef<{ id?: string } | null>(null);
  const focused = React.useRef<{ element: HTMLElement; id?: string } | null>(null);
  const hiddenIds = new Set(hidden);
  const menuActions = actions.filter(action => hiddenIds.has(action.id));
  if (!menuActions.length && open) setOpen(false);

  React.useLayoutEffect(() => {
    const root = row.current, measure = line.current;
    if (!root || !measure || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const sizes = Array.from(measure.children, child => child.getBoundingClientRect().width);
      const more = sizes.pop();
      const width = root.getBoundingClientRect().width;
      if (!width || !more) return;
      const gap = parseFloat(getComputedStyle(measure).columnGap) || 0;
      const ranked = actions.map((action, i) => ({ action, width: sizes[i] }))
        .sort((a, b) => (b.action.priority ?? 0) - (a.action.priority ?? 0));
      const count = visibleCount(ranked.map(item => item.width), width, gap, more);
      const next = ranked.slice(count).map(item => item.action.id);
      if (next.length === hidden.length && next.every((id, i) => hidden[i] === id)) return;
      const active = root.ownerDocument.activeElement;
      const id = active?.getAttribute("data-overflow-id");
      // Only transfer focus when the control being used changes its location.
      if (active && root.contains(active)) {
        if (active === trigger.current && !next.length) restore.current = {};
        if (id && next.includes(id)) restore.current = { id };
      } else if (open && active?.closest('[role="menu"]')?.getAttribute("aria-labelledby") === trigger.current?.id) {
        restore.current = { id: id ?? undefined };
      }
      setOpen(false);
      setHidden(next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    observer.observe(measure);
    for (const child of measure.children) observer.observe(child);
    return () => observer.disconnect();
  }, [actions, hidden, moreLabel, open]);

  React.useLayoutEffect(() => {
    const root = row.current;
    if (!root) {
      focused.current = restore.current = null;
      return;
    }
    // A reorder or permission change can remove a focused action even at the same width.
    const prior = focused.current;
    const active = root.ownerDocument.activeElement;
    if (!restore.current && prior && (!prior.element.isConnected || prior.element.matches(":disabled,[data-disabled]"))
      && (active === prior.element || active === root.ownerDocument.body)) {
      restore.current = { id: prior.id };
    }
    if (!restore.current) return;
    const { id } = restore.current;
    restore.current = null;
    const buttons = Array.from(row.current?.querySelectorAll<HTMLButtonElement>("button[data-overflow-id]:enabled:not([data-disabled])") ?? []);
    (buttons.find(el => el.dataset.overflowId === id) ?? trigger.current ?? buttons.at(-1))?.focus();
  }, [hidden, actions, menuActions.length, open]);

  if (!actions.length) return null;
  return (
    <div data-slot="overflow" role="group" aria-label={label} className={cn("relative min-w-0", className)}
      onFocusCapture={event => {
        focused.current = { element: event.target, id: event.target.dataset.overflowId };
      }}
      onBlurCapture={() => {
        // During a commit the old control can blur before its replacement mounts.
        const last = focused.current;
        queueMicrotask(() => { if (focused.current === last) focused.current = null; });
      }}>
      {/* Measure identical typography and hit sizes without portalling live actions, callbacks or IDs. */}
      <div aria-hidden inert className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden">
        <div ref={line} className="flex w-max gap-xs">
          {actions.map(action => <Button key={action.id} type="button" size="sm" variant="secondary" tabIndex={-1}>{action.label}</Button>)}
          <Button type="button" size="sm" variant="secondary" tabIndex={-1}>{moreLabel}</Button>
        </div>
      </div>
      <div ref={row} data-slot="overflow-row" className="flex min-w-0 flex-wrap items-center gap-xs">
        {actions.filter(action => !hiddenIds.has(action.id)).map(action => (
          <Button key={action.id} data-overflow-id={action.id} type="button" size="sm" variant="secondary"
            disabled={action.disabled} onClick={action.onSelect}>{action.label}</Button>
        ))}
        {menuActions.length > 0 && (
          <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger ref={trigger} render={<Button type="button" variant="secondary" size="sm" />}>{moreLabel}</DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {menuActions.map(action => (
                <DropdownMenuItem key={action.id} data-overflow-id={action.id} disabled={action.disabled}
                  onClick={() => { if (!action.disabled) action.onSelect(); }}>{action.label}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}
