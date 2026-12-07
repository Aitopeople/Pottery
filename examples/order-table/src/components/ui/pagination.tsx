import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  className?: string;
}

function windowOf(page: number, pageCount: number, size = 5): number[] {
  const start = Math.max(1, Math.min(page - Math.floor(size / 2), pageCount - size + 1));
  return Array.from({ length: Math.min(size, pageCount) }, (_, i) => start + i);
}

/** Narrow containers drop the page numbers and keep 이전 · 3 / 12 · 다음; the numbers return from `sm` up. */
export function Pagination({ page, pageCount, onPageChange, className }: PaginationProps) {
  return (
    <div data-slot="pagination" className={cn("@container", className)}>
      <nav aria-label="페이지 이동" className="flex items-center gap-2xs">
        <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="이전 페이지">
          이전
        </Button>
        <span className="hidden @sm:flex @sm:items-center @sm:gap-2xs">
          {windowOf(page, pageCount).map((p) => (
            <Button
              key={p}
              variant="ghost"
              size="sm"
              aria-current={p === page ? "page" : undefined}
              className={cn("min-w-[2.25rem] px-xs tabular-nums", p === page && "bg-primary-subtle text-primary")}
              onClick={() => onPageChange(p)}
            >
              {p}
            </Button>
          ))}
        </span>
        <Button variant="ghost" size="sm" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)} aria-label="다음 페이지">
          다음
        </Button>
        <span className="px-xs text-body-sm text-fg-subtle tabular-nums">
          {page} / {pageCount}
        </span>
      </nav>
    </div>
  );
}
