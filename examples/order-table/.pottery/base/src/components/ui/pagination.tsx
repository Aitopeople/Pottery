import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const defaultLabels = { navigation: "Pagination", previous: "Previous", next: "Next", previousPage: "Previous page", nextPage: "Next page" };

export interface PaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

function windowOf(page: number, pageCount: number, size = 5): number[] {
  const start = Math.max(1, Math.min(page - Math.floor(size / 2), pageCount - size + 1));
  return Array.from({ length: Math.min(size, pageCount) }, (_, i) => start + i);
}

/**
 * Fills its row and aligns to the end. The wrapper is a size container (so the page numbers can follow the
 * space Pagination gets, not the viewport), and a size container has no width of its own: without `w-full`
 * it collapsed to zero inside a flex row and the buttons overflowed to the right.
 * Narrow containers drop the page numbers and keep Previous · 3 / 12 · Next; the numbers return from `sm` up.
 * Previous and Next stay focusable when disabled, so pressing Next onto the last page keeps focus on it.
 */
export function Pagination({ page, pageCount, onPageChange, labels, className }: PaginationProps) {
  const l = { ...defaultLabels, ...labels };
  return (
    <div data-slot="pagination" className={cn("@container w-full", className)}>
      <nav aria-label={l.navigation} className="flex items-center justify-end gap-2xs">
        <Button variant="ghost" size="sm" disabled={page <= 1} focusableWhenDisabled onClick={() => onPageChange(page - 1)} aria-label={l.previousPage}>
          {l.previous}
        </Button>
        <span className="hidden @sm:flex @sm:items-center @sm:gap-2xs">
          {windowOf(page, pageCount).map((p) => (
            <Button
              key={p}
              variant="ghost"
              size="sm"
              aria-current={p === page ? "page" : undefined}
              className="min-w-[2.25rem] tabular-nums aria-[current=page]:bg-primary-subtle aria-[current=page]:text-primary-fg"
              onClick={() => onPageChange(p)}
            >
              {p}
            </Button>
          ))}
        </span>
        <Button variant="ghost" size="sm" disabled={page >= pageCount} focusableWhenDisabled onClick={() => onPageChange(page + 1)} aria-label={l.nextPage}>
          {l.next}
        </Button>
        <span className="px-xs text-body-sm text-fg-subtle tabular-nums">
          {page} / {pageCount}
        </span>
      </nav>
    </div>
  );
}
