import { ChevronRight } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { cn } from "@/lib/utils";

export interface TreeNode {
  id: string;
  label: string;
  children?: TreeNode[];
  /** A branch can be known before its children arrive. */
  hasChildren?: boolean;
  loading?: boolean;
  disabled?: boolean;
}

export interface TreeProps {
  items: TreeNode[];
  defaultExpanded?: string[];
  expanded?: readonly string[];
  onExpandedChange?: (ids: string[], node: TreeNode, open: boolean) => void;
  selectedIds?: readonly string[];
  onSelectedIdsChange?: (ids: string[], node: TreeNode) => void;
  renderNode?: (node: TreeNode, state: { selected: boolean; expanded: boolean; depth: number }) => React.ReactNode;
  /** Fixed-height rows for long visible branches. */
  windowing?: { height: number; rowHeight: number; overscan?: number };
  /** The disclosure always toggles without selecting. Choose icon to reserve row clicks for selection. */
  disclosureSide?: "start" | "end";
  /** CSS length per depth, independent of the base inset. */
  indent?: string;
  rowClassName?: string;
  expansionTrigger?: "row" | "icon";
  selected?: string;
  onSelect?: (node: TreeNode) => void;
  className?: string;
  "aria-label"?: string;
}

function flatten(nodes: TreeNode[], expanded: Set<string>, depth = 0, parent?: string): { node: TreeNode; depth: number; parent?: string }[] {
  return nodes.flatMap((node) => [
    { node, depth, parent },
    ...(node.children && expanded.has(node.id) ? flatten(node.children, expanded, depth + 1, node.id) : []),
  ]);
}

/** Ids from the root down to `id`, `id` excluded; undefined when `id` is not in the tree. */
function ancestorsOf(nodes: TreeNode[], id: string, trail: string[] = []): string[] | undefined {
  for (const node of nodes) {
    if (node.id === id) return trail;
    const found = node.children && ancestorsOf(node.children, id, [...trail, node.id]);
    if (found) return found;
  }
}

export function Tree({ items, defaultExpanded = [], expansionTrigger = "row", selected, onSelect, className, ...props }: TreeProps) {
  const [internal, setExpanded] = React.useState(() => new Set(defaultExpanded));
  const expanded = React.useMemo(() => props.expanded ? new Set(props.expanded) : internal, [internal, props.expanded]);
  const multi = props.selectedIds !== undefined;
  const picked = React.useMemo(() => new Set(props.selectedIds ?? (selected == null ? [] : [selected])), [props.selectedIds, selected]);
  const pick = (node: TreeNode) => {
    if (node.disabled) return;
    if (multi) {
      const next = new Set(picked);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      props.onSelectedIdsChange?.([...next], node);
    } else onSelect?.(node);
  };
  const [active, setActive] = React.useState<string | undefined>(selected ?? items[0]?.id);
  // Open the branches above the selected item when it changes, or when its item arrives. After that,
  // a branch the person closes stays closed.
  const [revealed, setRevealed] = React.useState<string>();
  if (!multi && selected !== revealed) {
    const above = selected === undefined ? [] : ancestorsOf(items, selected);
    if (above) {
      setRevealed(selected);
      if (selected !== undefined) setActive(selected);
      if (!props.expanded && above.some((id) => !expanded.has(id))) setExpanded(new Set([...expanded, ...above]));
    }
  }
  const rows = React.useMemo(() => flatten(items, expanded), [items, expanded]);
  const path = React.useMemo(() => {
    const path = new Set<string>();
    function mark(nodes: TreeNode[]) {
      let found = false;
      for (const node of nodes) {
        const child = node.children && mark(node.children);
        if (child) path.add(node.id);
        if (child || picked.has(node.id)) found = true;
      }
      return found;
    }
    if (picked.size) mark(items);
    return path;
  }, [items, picked]);
  const viewport = React.useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = React.useState(0);
  const win = props.windowing;
  const size = win && win.height > 0 && win.rowHeight > 0 ? win.rowHeight : 0;
  const extra = Math.max(0, Math.floor(win?.overscan ?? 3));
  const first = size ? Math.max(0, Math.floor(scroll / size) - extra) : 0;
  const last = win && size ? Math.ceil((scroll + win.height) / size) + extra : rows.length;
  const refs = React.useRef(new Map<string, HTMLDivElement>());
  // The active item may sit inside a closed branch (it moved when `items` changed): then the closest visible ancestor takes the Tab stop, so the tree is never skipped by Tab.
  const indices = React.useMemo(() => new Map(rows.map((row, i) => [row.node.id, i])), [rows]);
  const tabStop = React.useMemo(() =>
    active && indices.has(active) ? active : (ancestorsOf(items, active ?? "") ?? []).reverse().find(id => indices.has(id)) ?? rows[0]?.node.id,
  [active, indices, items, rows]);
  const mounted = size ? rows.slice(first, last) : rows;
  const pinned = tabStop && indices.get(tabStop);
  if (size && typeof pinned === "number" && (pinned < first || pinned >= last)) {
    if (pinned < first) mounted.unshift(rows[pinned]);
    else mounted.push(rows[pinned]);
  }

  const toggle = (node: TreeNode, open = !expanded.has(node.id)) => {
    if (node.disabled) return;
    const next = new Set(expanded);
    if (open) next.add(node.id);
    else next.delete(node.id);
    if (!props.expanded) setExpanded(next);
    props.onExpandedChange?.([...next], node, open);
  };
  const pending = React.useRef<string | undefined>(undefined);
  React.useLayoutEffect(() => {
    if (pending.current) {
      refs.current.get(pending.current)?.focus();
      pending.current = undefined;
    }
  });
  const focus = (id?: string) => {
    if (!id) return;
    setActive(id);
    if (size && viewport.current) {
      const top = (indices.get(id) ?? 0) * size;
      const el = viewport.current;
      if (top < el.scrollTop) el.scrollTop = top;
      else if (top + size > el.scrollTop + el.clientHeight) el.scrollTop = top + size - el.clientHeight;
      setScroll(el.scrollTop);
    }
    if (refs.current.has(id)) refs.current.get(id)?.focus();
    else pending.current = id;
  };

  // Type-ahead: letters typed within half a second build one search string.
  const typed = React.useRef({ text: "", at: 0 });
  const typeAhead = (key: string, index: number, now: number) => {
    const typedText = (now - typed.current.at < 500 ? typed.current.text : "") + key.toLocaleLowerCase();
    typed.current = { text: typedText, at: now };
    // The same letter pressed again ("sss") cycles through items starting with it; a longer string ("sn")
    // narrows the search and keeps the current item while it still matches.
    const repeated = [...typedText].every((c) => c === typedText[0]);
    const text = repeated ? typedText[0] : typedText;
    const start = repeated ? index + 1 : index;
    const order = [...rows.slice(start), ...rows.slice(0, start)];
    return order.find((r) => r.node.label.toLocaleLowerCase().startsWith(text))?.node.id;
  };

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.target !== e.currentTarget || e.defaultPrevented) return;
    const row = rows[index];
    const hasChildren = !!row.node.children?.length || !!row.node.hasChildren;
    const [forward, back] = getComputedStyle(e.currentTarget).direction === "rtl" ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
    if (e.key === "ArrowDown") focus(rows[index + 1]?.node.id);
    else if (e.key === "ArrowUp") focus(rows[index - 1]?.node.id);
    else if (e.key === forward && hasChildren) {
      if (!expanded.has(row.node.id)) toggle(row.node, true);
      else if (rows[index + 1]?.parent === row.node.id) focus(rows[index + 1].node.id);
    }
    else if (e.key === back) hasChildren && expanded.has(row.node.id) ? toggle(row.node, false) : focus(row.parent);
    else if (e.key === "Home") focus(rows[0]?.node.id);
    else if (e.key === "End") focus(rows[rows.length - 1]?.node.id);
    else if (e.key === "Enter" || e.key === " ") pick(row.node);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) focus(typeAhead(e.key, index, e.timeStamp));
    else return;
    e.preventDefault();
  };

  return (
    <div role="tree" ref={viewport} aria-multiselectable={multi || undefined}
      onScroll={size ? e => setScroll(e.currentTarget.scrollTop) : undefined}
      style={size ? { height: win?.height, overflowY: "auto", position: "relative" } : undefined} aria-label={props["aria-label"]} data-slot="tree" className={cn("flex flex-col text-body-sm text-fg", className)}>
      {size > 0 && <div aria-hidden style={{ height: rows.length * size, flexShrink: 0 }} />}
      {mounted.map(({ node, depth }) => {
        const index = indices.get(node.id)!;
        const hasChildren = !!node.children?.length || !!node.hasChildren;
        return (
          <div
            key={node.id}
            ref={(el) => {
              if (el) refs.current.set(node.id, el);
              else refs.current.delete(node.id);
            }}
            role="treeitem"
            aria-level={depth + 1}
            aria-expanded={hasChildren ? expanded.has(node.id) : undefined}
            aria-selected={picked.has(node.id)}
            aria-disabled={node.disabled || undefined}
            aria-busy={node.loading || undefined}
            data-selected-descendant={path.has(node.id) && !expanded.has(node.id) || undefined}
            tabIndex={tabStop === node.id ? 0 : -1}
            onClick={event => {
              if (event.defaultPrevented || (event.target as Element).closest('a,button,input,textarea,select,[contenteditable=true],[role=button]')) return;
              setActive(node.id);
              const disclosure = (event.target as Element).closest("[data-tree-toggle]");
              if (hasChildren && (disclosure || expansionTrigger === "row")) toggle(node);
              if (disclosure) return;
              pick(node);
            }}
            onKeyDown={(e) => onKeyDown(e, index)}
            style={{ ...(size ? { position: "absolute", insetInline: 0, height: size, top: index * size } as const : {}), paddingInlineStart: "calc(" + depth + " * (" + (props.indent ?? "1.25rem") + ") + 0.5rem)" }}
            className={cn("flex cursor-default items-center gap-xs rounded-sm py-2xs pe-xs outline-hidden select-none hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus aria-selected:bg-primary-subtle aria-selected:text-primary-fg",
              !size && "min-h-control-md pointer-coarse:min-h-touch",
              !size && expansionTrigger === "icon" && "pointer-coarse:py-0",
              props.rowClassName)}
          >
            <span data-tree-toggle={hasChildren || undefined} className={cn("inline-flex size-(--spacing-lg) shrink-0 items-center justify-center text-fg-subtle transition-transform", !size && expansionTrigger === "icon" && "pointer-coarse:size-touch", props.disclosureSide === "end" && "order-last ms-auto", hasChildren && expanded.has(node.id) && "rotate-90 rtl:-rotate-90", path.has(node.id) && !expanded.has(node.id) && "rounded-full bg-primary-subtle text-primary-fg ring-1 ring-current", !hasChildren && "invisible")} aria-hidden>
              <PotteryIcon name="right" glyph={ChevronRight} size="sm" className="rtl:-scale-x-100" />
            </span>
            {props.renderNode ? props.renderNode(node, { selected: picked.has(node.id), expanded: expanded.has(node.id), depth }) : node.label}
          </div>
        );
      })}
    </div>
  );
}
