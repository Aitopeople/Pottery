import * as React from "react";
import { cn } from "@/lib/utils";

export function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div data-slot="table-container" className="cn-container">
      <table data-slot="table" className={cn("cn-table", className)} {...props} />
    </div>
  );
}

export function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={cn("cn-header", className)} {...props} />;
}

export function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("cn-body", className)} {...props} />;
}

export interface TableRowProps extends React.ComponentProps<"tr"> {
  selected?: boolean;
}

export function TableRow({ selected, className, ...props }: TableRowProps) {
  return <tr data-slot="table-row" data-selected={selected ? "" : undefined} className={cn("cn-row", className)} {...props} />;
}

const aligns = { left: "cn-align-left", center: "cn-align-center", right: "cn-align-right" } as const;

/** `align` sets the text alignment; right-align amounts and counts. Headers are left-aligned by default. */
export function TableHead({ className, align = "left", ...props }: React.ComponentProps<"th"> & { align?: keyof typeof aligns }) {
  return <th data-slot="table-head" className={cn("cn-head", aligns[align], className)} {...props} />;
}

export function TableCell({ className, align, ...props }: React.ComponentProps<"td"> & { align?: keyof typeof aligns }) {
  return <td data-slot="table-cell" className={cn("cn-cell", align && aligns[align], className)} {...props} />;
}

export function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return <caption data-slot="table-caption" className={cn("cn-caption", className)} {...props} />;
}
