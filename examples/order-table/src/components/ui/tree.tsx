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
  const rows = flatten(items, expanded);
  const refs = React.useRef(new Map<string, HTMLDivElement>());
  // The active item may sit inside a closed branch (a `selected` deep in the tree, or a branch closed by click):
  // then the closest visible ancestor takes the Tab stop, so the tree is never skipped by Tab.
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

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const row = rows[index];
    const hasChildren = !!row.node.children?.length;
    if (e.key === "ArrowDown") focus(rows[index + 1]?.node.id);
    else if (e.key === "ArrowUp") focus(rows[index - 1]?.node.id);
    else if (e.key === "ArrowRight" && hasChildren) expanded.has(row.node.id) ? focus(rows[index + 1]?.node.id) : toggle(row.node.id, true);
    else if (e.key === "ArrowLeft") hasChildren && expanded.has(row.node.id) ? toggle(row.node.id, false) : focus(row.parent);
    else if (e.key === "Enter" || e.key === " ") onSelect?.(row.node);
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
            style={{ paddingLeft: "calc(" + depth + " * 1.25rem + 0.5rem)" }}
            className="flex cursor-default items-center gap-xs rounded-sm py-2xs pr-xs outline-hidden select-none hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus aria-selected:bg-primary-subtle aria-selected:text-primary"
          >
            <span className={cn("inline-flex w-[1rem] justify-center text-fg-subtle transition-transform", hasChildren && expanded.has(node.id) && "rotate-90", !hasChildren && "invisible")} aria-hidden>
              ›
            </span>
            {node.label}
          </div>
        );
      })}
    </div>
  );
}
