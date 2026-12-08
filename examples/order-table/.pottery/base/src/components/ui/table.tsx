import * as React from "react";
import { cn } from "@/lib/utils";

export function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table data-slot="table" className={cn("w-full caption-bottom border-collapse text-body-sm text-fg", className)} {...props} />
    </div>
  );
}

export function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={cn("border-b border-line", className)} {...props} />;
}

export function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("[&_tr:last-child]:border-b-0", className)} {...props} />;
}

export interface TableRowProps extends React.ComponentProps<"tr"> {
  selected?: boolean;
}

export function TableRow({ selected, className, ...props }: TableRowProps) {
  return <tr data-slot="table-row" data-selected={selected ? "" : undefined} className={cn("border-b border-line transition-colors hover:bg-surface-subtle data-selected:bg-primary-subtle", className)} {...props} />;
}

const aligns = { left: "text-left", center: "text-center", right: "text-right" } as const;

/** `align` sets the text alignment; right-align amounts and counts. Headers are left-aligned by default. */
export function TableHead({ className, align = "left", ...props }: React.ComponentProps<"th"> & { align?: keyof typeof aligns }) {
  return <th data-slot="table-head" className={cn("h-control-md px-(--table-head-padding-x) align-middle font-medium whitespace-nowrap text-fg-subtle has-[[role=checkbox]]:pr-0", aligns[align], className)} {...props} />;
}

export function TableCell({ className, align, ...props }: React.ComponentProps<"td"> & { align?: keyof typeof aligns }) {
  return <td data-slot="table-cell" className={cn("p-(--table-cell-padding) align-middle has-[[role=checkbox]]:pr-0", align && aligns[align], className)} {...props} />;
}

export function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return <caption data-slot="table-caption" className={cn("mt-sm text-body-sm text-fg-subtle", className)} {...props} />;
}
