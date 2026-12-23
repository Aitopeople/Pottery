import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFormat } from "@/components/ui/pottery-provider";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { BreakdownRow, DashboardContent, SeriesDefinition } from "./types";

export interface BreakdownTableProps<S extends string> {
  /** The table's words: title, description, the group column's header, the change column's header. */
  text: NonNullable<DashboardContent<string, S>["breakdown"]>;
  /** A column each; the first decides the order and the change. */
  series: SeriesDefinition<S>[];
  rows: BreakdownRow<S>[];
}

/**
 * The detail under the answer, for exploring: where the headline number came from. Its rows add up to the
 * headline number, so it has no total row; the total is already the first number on the page.
 */
export function BreakdownTable<S extends string>({ text, series, rows }: BreakdownTableProps<S>) {
  const f = useFormat();
  // Money as money; a count as a plain number, the way Stat writes it.
  const write = (measure: SeriesDefinition<S>, value: number) => (measure.format.kind === "currency" ? f.money(value) : f.number(value));
  const title = text.title;
  const [main] = series;
  // A change column only when the period has one to compare with; a column of dashes says nothing.
  const compares = rows.some((r) => r.previous !== undefined);
  const change = (row: BreakdownRow<S>) => {
    if (row.previous == null) return text.isNew;
    const diff = row.values[main.key] - row.previous;
    if (diff === 0) return f.text({ en: "No change", ko: "변화 없음" });
    return `${diff > 0 ? "+" : "−"}${write(main, Math.abs(diff))}`;
  };
  const sorted = [...rows].sort((a, b) => b.values[main.key] - a.values[main.key]);
  return (
    <Card variant="flat">
      <CardHeader>
        <CardTitle headingLevel={2}>{title}</CardTitle>
        <CardDescription>{text.description}</CardDescription>
      </CardHeader>
      <Table surface="plain" aria-label={title}>
        <TableHeader>
          <TableRow>
            <TableHead>{text.group}</TableHead>
            {series.map((s) => (
              <TableHead key={s.key} align="right">
                {s.label}
              </TableHead>
            ))}
            {compares && <TableHead align="right">{text.change}</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((row) => (
            <TableRow key={row.name}>
              <TableHead scope="row">{row.name}</TableHead>
              {series.map((s) => (
                <TableCell key={s.key} align="right" className="whitespace-nowrap">
                  {write(s, row.values[s.key])}
                </TableCell>
              ))}
              {compares && <TableCell align="right" className="whitespace-nowrap">{change(row)}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
