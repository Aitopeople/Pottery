// Checked by the shipped-source typecheck. Never bundled with consumer code.
import { Table } from "@/components/ui/table";
import { tableModel } from "@/components/ui/table-model";
import { sorting } from "@/components/ui/table-sorting";
import { selection } from "@/components/ui/table-selection";
import { virtualRows } from "@/components/ui/table-virtual";
import { tableFeatures, useTable, tanStackModel } from "@/components/ui/table-tanstack";
import { rowPages } from "@/components/ui/table-pagination";
import { globalSearch } from "@/components/ui/table-globalFiltering";

const rows = [{ id: "A", active: true }];
const columns = [{ key: "id", header: "ID", cell: (row: typeof rows[number]) => row.id, sortable: true }];
const fields = { rows, columns, getRowId: (row: typeof rows[number]) => row.id };
const model = tableModel({
  ...fields, sorting: sorting(), selection: selection<typeof rows[number]>({ canSelect: row => row.active }),
});
<Table model={model}>{view => <tbody>{view.rows.map(({ row }) => <tr key={row.id} />)}</tbody>}</Table>;
const windowed = tableModel({ ...fields, virtualRows: virtualRows() });
<Table model={windowed} maxHeight={250} />;

// @ts-expect-error records need a stable identity
tableModel({ rows, columns });
// @ts-expect-error choose either controlled or uncontrolled selection
selection({ value: [], defaultValue: [] });
// @ts-expect-error automatic windowing owns the body
<Table model={windowed}>{() => <tbody />}</Table>;
// @ts-expect-error flat data options are not native table attributes
<Table rows={rows} />;

const advanced = tableFeatures({ ...globalSearch(), ...rowPages() });
export function TypedEngine() {
  const table = useTable({ features: advanced, data: rows, columns: [{ accessorKey: "id" }] });
  const combined = tanStackModel(table, { virtualRows: virtualRows(), columns: { id: { edit: {
    value: row => row.id, save: row => { void row.active; },
  } } } });
  <Table model={combined} maxHeight={300} />;
  // @ts-expect-error automatic features require the model to render the body
  <Table model={combined}>{() => <tbody />}</Table>;
  // @ts-expect-error the live engine already owns sorting
  tanStackModel(table, { sorting: sorting() });
  return <Table model={tanStackModel(table)}>{engine => {
    engine.getColumn("id")?.getFilterValue();
    // @ts-expect-error pagination and filters do not opt into cell selection
    engine.getSelectedCellCount();
    return <tbody><tr><td>{engine.getPageCount()} {engine.getRowModel().rows[0]?.original.id}</td></tr></tbody>;
  }}</Table>;
}
