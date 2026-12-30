import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export interface DragMove {
  id: string;
  from: string;
  to: string;
  /** Insert before this item. Null means append. */
  beforeId: string | null;
}

type Target = { to: string; beforeId: string | null; afterId?: string };
type Session = {
  source: HTMLElement;
  id: string;
  from: string;
  pointer: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  bounds: DOMRect;
  preview: React.ReactNode;
  active: boolean;
  frame?: number;
  dispose?: () => void;
};
type DragContext = {
  scope: string;
  disabled: boolean;
  active?: string;
  target?: Target;
  begin: (event: React.PointerEvent<HTMLElement>, id: string, preview: React.ReactNode) => void;
  cancel: () => void;
};
const Context = React.createContext<DragContext | null>(null);
const Zone = React.createContext<string | null>(null);
function useDrag() {
  const value = React.useContext(Context);
  if (!value) throw new Error("Render drag controls inside DragDrop");
  return value;
}
const zoneSelector = "[data-drop-zone]";
const itemSelector = "[data-drag-item]";
const interactive = "button, input, select, textarea, label, a, summary, [role=button], [role=checkbox], [role=switch], [role=link], [contenteditable], [tabindex], [data-no-drag]";

function locate(session: Session, scope: string): Target | undefined {
  const { source, id, x, y, from } = session;
  const zone = source.ownerDocument.elementFromPoint(x, y)?.closest<HTMLElement>(zoneSelector);
  if (!zone || zone.dataset.dropScope !== scope || zone.hasAttribute("data-drop-disabled")) return;
  const to = zone.dataset.dropZone!;
  if (!zone.hasAttribute("data-sortable")) return to === from ? undefined : { to, beforeId: null };
  const items = Array.from(zone.querySelectorAll<HTMLElement>(itemSelector)).filter(item =>
    item.closest(zoneSelector) === zone && item.getClientRects().length > 0);
  const others = items.filter(item => item !== source);
  const before = others.find(item => {
    const rect = item.getBoundingClientRect();
    return y < rect.top + rect.height / 2;
  });
  const beforeId = before?.dataset.dragItem ?? null;
  if (from === to) {
    const next = items[items.indexOf(source) + 1]?.dataset.dragItem ?? null;
    if (next === beforeId || beforeId === id) return;
  }
  return { to, beforeId, afterId: before ? undefined : others.at(-1)?.dataset.dragItem };
}

// Follow the nearest scrollable edge, including a board inside a dashboard frame.
function scrollEdge(session: Session) {
  const { source, x, y } = session;
  const doc = source.ownerDocument;
  const view = doc.defaultView!;
  const delta = (point: number, start: number, end: number) => {
    const edge = Math.min(44, (end - start) / 4);
    if (point < start || point > end) return 0;
    if (point < start + edge) return -Math.ceil((start + edge - point) / 3);
    if (point > end - edge) return Math.ceil((point - end + edge) / 3);
    return 0;
  };
  for (let el = doc.elementFromPoint(x, y); el; el = el.parentElement) {
    const root = el === doc.scrollingElement;
    if (!root && el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight) continue;
    const style = view.getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const dx = root || /auto|scroll/.test(style.overflowX) ? delta(x, root ? 0 : r.left, root ? view.innerWidth : r.right) : 0;
    const dy = root || /auto|scroll/.test(style.overflowY) ? delta(y, root ? 0 : r.top, root ? view.innerHeight : r.bottom) : 0;
    if (dx || dy) {
      const left = el.scrollLeft;
      const top = el.scrollTop;
      el.scrollLeft += dx;
      el.scrollTop += dy;
      if (el.scrollLeft !== left || el.scrollTop !== top) return true;
    }
  }
  return false;
}

export interface DragDropProps {
  children: React.ReactNode;
  disabled?: boolean;
  onMove: (move: DragMove) => void;
  canDrop?: (move: DragMove) => boolean;
}

/** No native drag image and no live reordering. Only a validated release commits. */
export function DragDrop({ children, disabled = false, onMove, canDrop }: DragDropProps) {
  const scope = React.useId();
  const session = React.useRef<Session | null>(null);
  const [active, setActive] = React.useState<Session>();
  const [target, setTarget] = React.useState<Target>();
  const overlay = React.useRef<HTMLDivElement>(null);
  const callbacks = React.useRef({ onMove, canDrop });
  React.useLayoutEffect(() => { callbacks.current = { onMove, canDrop }; });

  const cancel = React.useCallback(() => {
    const current = session.current;
    if (!current) return;
    session.current = null;
    current.dispose?.();
    const { source, pointer, frame } = current;
    if (frame !== undefined) source.ownerDocument.defaultView?.cancelAnimationFrame(frame);
    if (source.hasPointerCapture?.(pointer)) source.releasePointerCapture(pointer);
    setActive(undefined);
    setTarget(undefined);
  }, []);

  React.useLayoutEffect(() => {
    if (disabled) cancel();
    return cancel;
  }, [disabled, cancel]);

  const position = () => {
    const current = session.current;
    if (!current || !overlay.current) return;
    const { bounds, x, y, startX, startY } = current;
    overlay.current.style.transform = "translate3d(" + (bounds.left + x - startX) + "px," + (bounds.top + y - startY) + "px,0) scale(0.92)";
  };
  React.useLayoutEffect(position, [active]);

  const begin: DragContext["begin"] = (event, id, preview) => {
    if (disabled || session.current || event.button !== 0 || !event.isPrimary || event.defaultPrevented) return;
    const source = event.currentTarget;
    const zone = source.closest<HTMLElement>(zoneSelector);
    if (!zone || zone.dataset.dropScope !== scope || zone.hasAttribute("data-drop-disabled")) return;
    const doc = source.ownerDocument;
    const view = doc.defaultView!;
    const current: Session = {
      source, id, from: zone.dataset.dropZone!, pointer: event.pointerId, preview,
      x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY,
      bounds: source.getBoundingClientRect(), active: false,
    };
    session.current = current;
    const valid = () => source.isConnected && !source.hasAttribute("data-drag-disabled")
      && source.closest(zoneSelector) === zone && zone.dataset.dropZone === current.from
      && !zone.hasAttribute("data-drop-disabled") && source.dataset.dragItem === id;
    const destination = () => {
      const over = locate(current, scope);
      if (!over) return;
      const { to, beforeId } = over;
      return callbacks.current.canDrop?.({ id, from: current.from, to, beforeId }) === false ? undefined : over;
    };
    const refresh = () => {
      const over = destination();
      setTarget(prev => prev?.to === over?.to && prev?.beforeId === over?.beforeId && prev?.afterId === over?.afterId ? prev : over);
    };
    const tick = () => {
      current.frame = undefined;
      if (session.current !== current) return;
      if (!valid()) return cancel();
      position();
      const scrolled = scrollEdge(current);
      refresh();
      if (scrolled) current.frame = view.requestAnimationFrame(tick);
    };
    const schedule = () => {
      if (current.active && current.frame === undefined) current.frame = view.requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== current.pointer) return;
      current.x = e.clientX;
      current.y = e.clientY;
      if (!current.active) {
        if (Math.hypot(current.x - current.startX, current.y - current.startY) < 5) return;
        if (!valid()) return cancel();
        current.active = true;
        setActive(current);
      }
      schedule();
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== current.pointer) return;
      current.x = e.clientX;
      current.y = e.clientY;
      const over = current.active && valid() && destination();
      cancel();
      if (over) callbacks.current.onMove({ id, from: current.from, to: over.to, beforeId: over.beforeId });
    };
    const abort = (e: PointerEvent) => { if (e.pointerId === current.pointer) cancel(); };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); cancel(); }
    };
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    current.dispose = () => controller.abort();
    doc.addEventListener("scroll", schedule, options);
    doc.addEventListener("pointermove", move, options);
    doc.addEventListener("pointerup", end, options);
    doc.addEventListener("pointercancel", abort, options);
    source.addEventListener("lostpointercapture", abort, options);
    doc.addEventListener("keydown", escape, options);
    doc.addEventListener("visibilitychange", cancel, options);
    // A focused input loses focus on pointerdown. Only cancel if the window itself blurs.
    view.addEventListener("blur", cancel, { signal: controller.signal });
    try { source.setPointerCapture?.(event.pointerId); } catch { cancel(); }
  };

  return (
    <Context.Provider value={{ scope, disabled, active: active?.id, target, begin, cancel }}>
      {children}
      {active && createPortal(
        <DragOverlay ref={overlay} width={active.bounds.width} height={active.bounds.height}>{active.preview}</DragOverlay>,
        // In the source's own section, so the preview keeps its theme.
        active.source.closest("body :is([data-color-scheme], [data-page-theme])") ?? active.source.ownerDocument.body,
      )}
    </Context.Provider>
  );
}

export interface DroppableProps {
  zoneId: string;
  children: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

function DropZone({ zoneId, children, className, disabled, sortable }: DroppableProps & { sortable: boolean }) {
  const { scope, target } = useDrag();
  const over = target?.to === zoneId;
  return (
    <Zone.Provider value={zoneId}>
      <div data-drop-scope={scope} data-drop-zone={zoneId} data-drop-disabled={disabled || undefined}
        data-sortable={sortable || undefined} data-over={over || undefined} className={cn("cn-zone", className)}>
        {children}
        {over && !target.beforeId && !target.afterId && <DropIndicator edge="end" />}
      </div>
    </Zone.Provider>
  );
}

/** Accepts transfers at the end of the zone. */
export function Droppable(props: DroppableProps) {
  return <DropZone {...props} sortable={false} />;
}

/** A vertical collection. The pointer selects the nearest insertion boundary. */
export function Sortable(props: DroppableProps) {
  return <DropZone {...props} sortable />;
}

export interface DraggableProps {
  itemId: string;
  children: React.ReactNode;
  /** A single, presentational view without live controls or duplicate DOM IDs. */
  preview: React.ReactNode;
  disabled?: boolean;
  handleOnly?: boolean;
  className?: string;
}

export function Draggable({ itemId, children, preview, handleOnly, disabled, className }: DraggableProps) {
  const drag = useDrag();
  const zone = React.useContext(Zone);
  const locked = disabled || drag.disabled;
  const active = drag.active === itemId;
  const target = drag.target?.to === zone ? drag.target : undefined;
  const edge = target?.beforeId === itemId ? "start" : target?.afterId === itemId ? "end" : undefined;
  const cancel = drag.cancel;
  React.useLayoutEffect(() => {
    if (active && locked) cancel();
    return () => { if (active) cancel(); };
  }, [active, locked, cancel, zone]);
  return (
    <div data-drag-item={itemId} data-drag-disabled={locked || undefined} data-dragging={active || undefined}
      className={cn("cn-item", !locked && !handleOnly && "cn-grab", className)}
      onDragStart={event => event.preventDefault()}
      onPointerDown={event => {
        const el = event.target as Element;
        if (locked || el.closest(itemSelector) !== event.currentTarget) return;
        const handle = el.closest("[data-drag-handle]");
        if (!handle && (handleOnly || event.pointerType === "touch")) return;
        const control = el.closest(interactive);
        if (control && event.currentTarget.contains(control)) return;
        drag.begin(event, itemId, preview);
      }}>
      {children}
      {edge && <DropIndicator edge={edge} />}
    </div>
  );
}

/** Pointer grip. Expose an equivalent keyboard and single-click action alongside it. */
export function DragHandle({ children }: { children: React.ReactNode }) {
  return <span data-drag-handle="" aria-hidden="true" className="cn-handle">{children}</span>;
}

export function DropIndicator({ edge }: { edge: "start" | "end" }) {
  return <span aria-hidden="true" data-drop-indicator={edge} className={cn("cn-indicator", edge === "start" ? "cn-start" : "cn-end")} />;
}

export function DragOverlay({ children, width, height, ref }: {
  children: React.ReactNode;
  width: number;
  height: number;
  ref?: React.Ref<HTMLDivElement>;
}) {
  return (
    <div ref={ref} data-slot="drag-overlay" aria-hidden="true" inert className="cn-overlay" style={{ width, height }}>
      {children}
    </div>
  );
}

/** Shared immutable ordering for pointer and command moves. Stale IDs preserve the input. */
export function applyDragMove<T>(zones: Record<string, readonly T[]>, move: DragMove, getId: (item: T) => string) {
  const { from, to, id, beforeId } = move;
  if (!Object.hasOwn(zones, from) || !Object.hasOwn(zones, to) || id === beforeId) return zones;
  const source = zones[from];
  const index = source.findIndex(item => getId(item) === id);
  if (index < 0 || (from !== to && zones[to].some(item => getId(item) === id))) return zones;
  const remaining = source.slice();
  const [item] = remaining.splice(index, 1);
  const next = from === to ? remaining : zones[to].slice();
  const at = beforeId === null ? next.length : next.findIndex(entry => getId(entry) === beforeId);
  if (at < 0 || (from === to && index === at)) return zones;
  next.splice(at, 0, item);
  return { ...zones, [from]: remaining, [to]: next };
}
