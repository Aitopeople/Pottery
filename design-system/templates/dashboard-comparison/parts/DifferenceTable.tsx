import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import type { ComparedGroup } from "./ComparisonChart";

/**
 * Optional: the exact numbers behind the chart, ordered by how far apart the sides are, so the biggest
 * differences come first. It shows revenue only: the chart already switches measures, and a second
 * switch here would only repeat it.
 */
export function DifferenceTable({ groups, names }: { groups: ComparedGroup[]; names: { a: string; b: string } }) {
  const title = sample({ en: "Revenue gap by category", ko: "카테고리별 매출 차이" });
  const gap = (g: ComparedGroup) => g.a.revenue - g.b.revenue;
  const sorted = [...groups].sort((x, y) => Math.abs(gap(y)) - Math.abs(gap(x)));
  const write = (value: number) => (value === 0 ? sample({ en: "Same", ko: "같음" }) : `${value > 0 ? "+" : "−"}${formatMoney(Math.abs(value))}`);
  return (
    <Card>
      <CardHeader>
        <CardTitle headingLevel={2}>{title}</CardTitle>
        <CardDescription>
          {sample({ en: `${names.a} minus ${names.b}, widest gap first`, ko: `${names.a} 매출에서 ${names.b} 매출을 뺀 값, 차이가 큰 순서` })}
        </CardDescription>
      </CardHeader>
      <Table aria-label={title}>
        <TableHeader>
          <TableRow>
            <TableHead>{sample({ en: "Category", ko: "카테고리" })}</TableHead>
            <TableHead align="right">{names.a}</TableHead>
            <TableHead align="right">{names.b}</TableHead>
            <TableHead align="right">{sample({ en: "Gap", ko: "차이" })}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((g) => (
            <TableRow key={g.name}>
              <TableCell>{g.name}</TableCell>
              <TableCell align="right">{formatMoney(g.a.revenue)}</TableCell>
              <TableCell align="right">{formatMoney(g.b.revenue)}</TableCell>
              <TableCell align="right">{write(gap(g))}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
