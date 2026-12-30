import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Table } from "@/components/ui/table";
import { tableModel, type TableColumn } from "@/components/ui/table-model";
import { editing } from "@/components/ui/table-editing";
import { selection } from "@/components/ui/table-selection";
import { virtualRows } from "@/components/ui/table-virtual";
import { Pagination } from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import "./styles/global.css";

const params = new URLSearchParams(location.search);
const virtual = params.get("mode") === "virtual";
const size = params.get("rows") === "10000" ? 10000 : 2000;
const pageSize = 50;
const initial = Array.from({ length: size }, (_, i) => ({
  id: "R" + String(i + 1).padStart(5, "0"),
  title: i % 7 ? "Studio " + (i % 20) : "Saturday afternoon · Glazing techniques and materials",
  hours: (i * 17) % 80,
  seats: (i * 13) % 40,
}));
type Row = typeof initial[number];

function MeasureTable() {
  const [records, update] = useState(initial);
  const [reverse, sort] = useState(false);
  const [query, find] = useState("");
  const [page, go] = useState(1);
  const [selected, select] = useState<string[]>([]);
  // Both presentations sort and filter the complete input. Only the rendered range differs.
  const matches = useMemo(() => records.filter(row => row.title.includes(query))
    .sort((a, b) => (reverse ? -1 : 1) * a.id.localeCompare(b.id)), [records, query, reverse]);
  const rows = useMemo(() => virtual ? matches : matches.slice((page - 1) * pageSize, page * pageSize), [matches, page]);
  const columns = useMemo<TableColumn<Row>[]>(() => [
    { key: "id", header: "ID", cell: row => row.id },
    { key: "title", header: "Class", cell: row => row.title, edit: {
      value: row => row.title,
      save: (row, title) => update(data => data.map(item => item.id === row.id ? { ...item, title } : item)),
    } },
    { key: "hours", header: "Hours", cell: row => row.hours },
    { key: "seats", header: "Seats", cell: row => row.seats },
  ], []);
  return <div className="mx-auto grid max-w-5xl grid-cols-1 gap-sm p-md">
    <h1>{size} classes · {virtual ? "Virtual rows" : "50 per page"}</h1>
    <div className="flex flex-wrap items-center gap-sm">
      <Button aria-pressed={reverse} onClick={() => { sort(!reverse); go(1); }}>Reverse ID order</Button>
      <label>Find a class<Input type="search" value={query} onChange={event => { find(event.target.value); go(1); }} /></label>
      <span role="status">{matches.length} results · {selected.length} selected</span>
    </div>
    <Table aria-label="Classes" layout="fixed" maxHeight={400} stickyHeader model={tableModel({
      columns, rows, getRowId: row => row.id, editing: editing(), selection: selection({ value: selected, onChange: select }),
      virtualRows: virtual ? virtualRows() : undefined,
    })} />
    {!virtual && <Pagination page={page} pageCount={Math.ceil(matches.length / pageSize)} onPageChange={go} />}
  </div>;
}

createRoot(document.getElementById("root")!).render(<MeasureTable />);
