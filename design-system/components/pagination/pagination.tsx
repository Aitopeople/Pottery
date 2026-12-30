import * as React from "react";
import { Button } from "@/components/ui/button";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { navigation: "Pagination", previous: "Previous", next: "Next", previousPage: "Previous page", nextPage: "Next page" };
const koreanLabels: typeof defaultLabels = { navigation: "페이지 이동", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface PaginationProps {
  page: number;
  /** Omit the total when paging through an open-ended result. */
  pageCount?: number | null;
  hasNext?: boolean;
  hasPrevious?: boolean;
  summary?: React.ReactNode;
  /** Hold keyboard focus and block duplicate requests until the current page arrives. */
  pending?: boolean;
  /** Maximum number of page buttons. Zero keeps just the summary and adjacent controls. */
  visiblePages?: number;
  onPageChange: (page: number) => void;
  /** Built-in text, in the current language. Pass only the entries to change. */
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
export function Pagination({ page, pageCount, hasNext, hasPrevious, summary, onPageChange, pending = false, visiblePages = 5, labels, className }: PaginationProps) {
  const l = useLabels(allLabels, labels);
  return (
    <div data-slot="pagination" className={cn("cn-container", className)}>
      <nav aria-busy={pending || undefined} aria-label={l.navigation} className="cn-root">
        <Button variant="ghost" size="sm" disabled={pending || page <= 1 || hasPrevious === false || (pageCount != null && pageCount < 1)} focusableWhenDisabled onClick={() => onPageChange(page - 1)} aria-label={l.previousPage}>
          {l.previous}
        </Button>
        <span className="cn-pages">
          {pageCount != null && windowOf(page, pageCount, Math.max(0, Math.floor(visiblePages))).map((p) => (
            <Button
              key={p}
              variant="ghost"
              size="sm"
              disabled={pending}
              focusableWhenDisabled
              aria-current={p === page ? "page" : undefined}
              className="cn-page"
              onClick={() => onPageChange(p)}
            >
              {p}
            </Button>
          ))}
        </span>
        <span className="cn-summary" aria-live="polite" aria-atomic="true">
          {summary !== undefined ? summary : pageCount == null ? page : pageCount > 0 && <>{page} / {pageCount}</>}
        </span>
        <Button variant="ghost" size="sm" disabled={pending || (pageCount == null ? !hasNext : page >= pageCount || hasNext === false)} focusableWhenDisabled onClick={() => onPageChange(page + 1)} aria-label={l.nextPage}>
          {l.next}
        </Button>
      </nav>
    </div>
  );
}

type PageAnchor = React.ComponentPropsWithoutRef<"a"> & { href: string };

export interface PaginationLinksProps extends Pick<PaginationProps, "page" | "labels" | "className"> {
  pageCount: number;
  href: (page: number) => string;
  renderLink?: (props: PageAnchor) => React.ReactNode;
}

/** URL-backed pagination. A router adapter must forward the href and anchor attributes. */
export function PaginationLinks({ page, pageCount, href, labels, className, renderLink }: PaginationLinksProps) {
  const l = useLabels(allLabels, labels);
  if (pageCount <= 1) return null;
  const pages = Array.from(new Set([1, ...windowOf(page, pageCount), pageCount]));
  function link(target: number, rel?: "prev" | "next") {
    const props: PageAnchor = {
      href: href(target), rel, className: "cn-link",
      "aria-current": !rel && target === page ? "page" : undefined,
      "aria-label": rel === "prev" ? l.previousPage : rel === "next" ? l.nextPage : undefined,
      children: rel === "prev" ? l.previous : rel === "next" ? l.next : target,
    };
    return renderLink ? renderLink(props) : <a {...props} />;
  }
  return (
    <nav data-slot="pagination-links" aria-label={l.navigation} className={cn("cn-links", className)}>
      {page > 1 && link(page - 1, "prev")}
      {pages.map((target, i) => (
        <React.Fragment key={target}>
          {i > 0 && pages[i - 1]! + 1 < target && <span aria-hidden="true">…</span>}
          {link(target)}
        </React.Fragment>
      ))}
      {page < pageCount && link(page + 1, "next")}
    </nav>
  );
}
