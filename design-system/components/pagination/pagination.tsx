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

export function Pagination({ page, pageCount, onPageChange, className }: PaginationProps) {
  return (
    <nav aria-label="페이지 이동" data-slot="pagination" className={cn("cn-root", className)}>
      <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="이전 페이지">
        이전
      </Button>
      {windowOf(page, pageCount).map((p) => (
        <Button
          key={p}
          variant="ghost"
          size="sm"
          aria-current={p === page ? "page" : undefined}
          className={cn("cn-page", p === page && "cn-current")}
          onClick={() => onPageChange(p)}
        >
          {p}
        </Button>
      ))}
      <Button variant="ghost" size="sm" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)} aria-label="다음 페이지">
        다음
      </Button>
      <span className="cn-summary">
        {page} / {pageCount}
      </span>
    </nav>
  );
}
