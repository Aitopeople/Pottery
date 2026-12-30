import { ArrowDown, ArrowUp, ChevronsUpDown, ChevronDown, ChevronRight, ChevronUp } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import { cn } from "@/lib/utils";

export function SortIcon({ direction }: { direction: "asc" | "desc" | null }) {
  return <PotteryIcon size="sm" className={direction ? "cn-sort-icon-active" : "cn-sort-icon"}
    name={direction === "asc" ? "sortAsc" : direction === "desc" ? "sortDesc" : "sort"}
    glyph={direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ChevronsUpDown} />;
}

export function Disclosure({ tree, visible, label, controls, className, onClick }: {
  tree?: boolean; visible: boolean; label: string; controls?: string; className?: string; onClick: () => void;
}) {
  const branch = tree && !visible;
  const up = !tree && visible;
  return <button type="button" className={cn("cn-expand", className)} aria-expanded={visible}
    aria-controls={visible ? controls : undefined} aria-label={label} onClick={onClick}>
    <PotteryIcon name={branch ? "right" : up ? "up" : "down"}
      glyph={branch ? ChevronRight : up ? ChevronUp : ChevronDown}
      className={branch ? "rtl:-scale-x-100" : undefined} />
  </button>;
}
