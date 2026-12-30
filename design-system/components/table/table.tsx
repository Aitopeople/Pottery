import type * as React from "react";
import { TableRoot, type TableMarkupProps } from "./table-parts";
export { TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow, type TableMarkupProps, type TableRowProps } from "./table-parts";

// Keep the native entry independent even at type-check time. Optional models
// supply the renderer, never an import back to a potentially absent module.
export interface TableBinding<View, Auto extends boolean = false> {
  automatic: Auto;
  render: (root: Omit<TableMarkupProps, "children">, children?: (view: View) => React.ReactNode) => React.ReactNode;
}

interface TableOptions<View, Auto extends boolean> {
  surface?: "plain" | "quiet" | "inset" | "outlined";
  density?: "compact" | "regular" | "spacious";
  overflowMode?: "wrap" | "nowrap" | "truncate" | "fade";
  layout?: "auto" | "fixed";
  stickyHeader?: boolean;
  maxHeight?: React.CSSProperties["maxHeight"];
  reserveRows?: number;
  model?: TableBinding<View, Auto>;
  "aria-label"?: string;
  className?: string;
}

export type TableProps<View = never, Auto extends boolean = false> =
  TableOptions<View, Auto> & Omit<TableMarkupProps, "children"> & (
    | { model?: never; children?: React.ReactNode }
    | { model: TableBinding<View, Auto>; children?: Auto extends true ? never : (view: View) => React.ReactNode }
  );

export function Table<View, Auto extends boolean = false>({ model, children, ...root }: TableProps<View, Auto>) {
  if (model) return model.render(root, children);
  return <TableRoot {...root}>{children}</TableRoot>;
}
