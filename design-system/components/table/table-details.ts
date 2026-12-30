import type * as React from "react";
import { expansion } from "./table-expansion";

export function details<T>(render: (row: T) => React.ReactNode, layout: "row" | "viewport" = "row") {
  return { render, layout, expansion: expansion<T>() };
}
