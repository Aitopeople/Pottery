import * as React from "react";
import { cn } from "@/lib/utils";

export interface TreeNode {
  id: string;
  label: string;
  children?: TreeNode[];
}

export interface TreeProps {
  items: TreeNode[];
  defaultExpanded?: string[];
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

export function Tree({ items, defaultExpanded = [], selected, onSelect, className, ...props }: TreeProps) {
  const [expanded, setExpanded] = React.useState(() => new Set(defaultExpanded));
  const [active, setActive] = React.useState<string | undefined>(selected ?? items[0]?.id);
  // Open the branches above the selected item when it changes, or when its item arrives. After that,
  // a branch the person closes stays closed.
  const [revealed, setRevealed] = React.useState<string>();
  if (selected !== revealed) {
    const above = selected === undefined ? [] : ancestorsOf(items, selected);
    if (above) {
      setRevealed(selected);
      if (selected !== undefined) setActive(selected);
      if (above.some((id) => !expanded.has(id))) setExpanded(new Set([...expanded, ...above]));
    }
  }
  const rows = flatten(items, expanded);
  const refs = React.useRef(new Map<string, HTMLDivElement>());
  // The active item may sit inside a closed branch (it moved when `items` changed): then the closest visible ancestor takes the Tab stop, so the tree is never skipped by Tab.
  const visible = new Set(rows.map((r) => r.node.id));
  const tabStop =
    active && visible.has(active) ? active : (ancestorsOf(items, active ?? "") ?? []).reverse().find((id) => visible.has(id)) ?? rows[0]?.node.id;

  const toggle = (id: string, open?: boolean) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (open ?? !next.has(id)) next.add(id);
      else next.delete(id);
      return next;
    });
  const focus = (id?: string) => {
    if (!id) return;
    setActive(id);
    refs.current.get(id)?.focus();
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
    const row = rows[index];
    const hasChildren = !!row.node.children?.length;
    const [forward, back] = getComputedStyle(e.currentTarget).direction === "rtl" ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
    if (e.key === "ArrowDown") focus(rows[index + 1]?.node.id);
    else if (e.key === "ArrowUp") focus(rows[index - 1]?.node.id);
    else if (e.key === forward && hasChildren) expanded.has(row.node.id) ? focus(rows[index + 1]?.node.id) : toggle(row.node.id, true);
    else if (e.key === back) hasChildren && expanded.has(row.node.id) ? toggle(row.node.id, false) : focus(row.parent);
    else if (e.key === "Home") focus(rows[0]?.node.id);
    else if (e.key === "End") focus(rows[rows.length - 1]?.node.id);
    else if (e.key === "Enter" || e.key === " ") onSelect?.(row.node);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) focus(typeAhead(e.key, index, e.timeStamp));
    else return;
    e.preventDefault();
  };

  return (
    <div role="tree" aria-label={props["aria-label"]} data-slot="tree" className={cn("flex flex-col text-body-sm text-fg", className)}>
      {rows.map(({ node, depth }, index) => {
        const hasChildren = !!node.children?.length;
        return (
          <div
            key={node.id}
            ref={(el) => {
              if (el) refs.current.set(node.id, el);
            }}
            role="treeitem"
            aria-level={depth + 1}
            aria-expanded={hasChildren ? expanded.has(node.id) : undefined}
            aria-selected={selected === node.id}
            tabIndex={tabStop === node.id ? 0 : -1}
            onClick={() => {
              setActive(node.id);
              if (hasChildren) toggle(node.id);
              onSelect?.(node);
            }}
            onKeyDown={(e) => onKeyDown(e, index)}
            style={{ paddingInlineStart: "calc(" + depth + " * 1.25rem + 0.5rem)" }}
            className="flex cursor-default items-center gap-xs rounded-sm py-2xs pe-xs outline-hidden select-none hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus aria-selected:bg-primary-subtle aria-selected:text-primary-fg"
          >
            <span className={cn("inline-flex w-[1rem] justify-center text-fg-subtle transition-transform", hasChildren && expanded.has(node.id) && "rotate-90 rtl:-rotate-90", !hasChildren && "invisible")} aria-hidden>
              <svg className="rtl:-scale-x-100" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="m4.5 3 3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            {node.label}
          </div>
        );
      })}
    </div>
  );
}
