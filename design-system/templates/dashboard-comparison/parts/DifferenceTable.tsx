import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatStatValue } from "@/components/ui/stat";
import { formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import type { ComparedGroup, ComparedMeasure, ComparisonContent } from "./types";

export interface DifferenceTableProps<S extends string> {
  /** The table's words: title, description, the group column's header. */
  text: NonNullable<ComparisonContent<S>["gaps"]>;
  /** The measure the table shows: the content's first. */
  measure: ComparedMeasure<S>;
  groups: ComparedGroup<S>[];
  names: { a: string; b: string };
}

/**
 * Optional: the exact numbers behind the chart, ordered by how far apart the sides are, so the biggest
 * differences come first. It shows one measure only: the chart already switches measures, and a second
 * switch here would only repeat it.
 */
export function DifferenceTable<S extends string>({ text, measure, groups, names }: DifferenceTableProps<S>) {
  const title = text.title;
  const key = measure.key;
  const money = (value: number) => (measure.format.kind === "currency" ? formatMoney(value) : formatStatValue(value));
  const gap = (g: ComparedGroup<S>) => g.a[key] - g.b[key];
  const sorted = [...groups].sort((x, y) => Math.abs(gap(y)) - Math.abs(gap(x)));
  const write = (value: number) => (value === 0 ? sample({ en: "Same", ko: "같음" }) : `${value > 0 ? "+" : "−"}${money(Math.abs(value))}`);
  return (
    <Card variant="flat">
      <CardHeader>
        <CardTitle headingLevel={2}>{title}</CardTitle>
        <CardDescription>{text.description(names.a, names.b)}</CardDescription>
      </CardHeader>
      <Table surface="plain" aria-label={title}>
        <TableHeader>
          <TableRow>
            <TableHead>{text.group}</TableHead>
            <TableHead align="right">{names.a}</TableHead>
            <TableHead align="right">{names.b}</TableHead>
            <TableHead align="right">{sample({ en: "Gap", ko: "차이" })}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((g) => (
            <TableRow key={g.name}>
              <TableHead scope="row">{g.name}</TableHead>
              <TableCell align="right" className="whitespace-nowrap">{money(g.a[key])}</TableCell>
              <TableCell align="right" className="whitespace-nowrap">{money(g.b[key])}</TableCell>
              <TableCell align="right" className="whitespace-nowrap">{write(gap(g))}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
