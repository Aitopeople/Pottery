import * as React from "react";
import { rowSelectionFeature } from "@tanstack/table-core";
import { Checkbox } from "@/components/ui/checkbox";
import { TableCell } from "./table-parts";
import type { Control, Selection } from "./table-types";

const SelectionCell = React.memo(function SelectionCell({ id, label, checked, disabled, change }: {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  change: (id: string, checked: boolean) => void;
}) {
  return (
    <TableCell data-control="" align="center" className="cn-select-cell">
      <div className="cn-select-control">
        <Checkbox aria-label={label} checked={checked} disabled={disabled} onCheckedChange={next => change(id, next)} />
      </div>
    </TableCell>
  );
});

const features = { rowSelectionFeature };
export function selection<T>({ canSelect, disabled, matching, ...state }:
  Control<string[]> & Pick<Selection<T>, "canSelect" | "disabled" | "matching"> = {}): Selection<T> {
  return { state, features, canSelect, disabled, matching, Checkbox, Cell: SelectionCell };
}
