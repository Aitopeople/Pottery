import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatLocale, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";

/** One row of the breakdown: raw values for this period, and the period before's revenue when it exists. */
export interface CategoryRow {
  name: string;
  revenue: number;
  orders: number;
  /** null for a category that did not sell in the period before; leave out when no period compares. */
  previousRevenue?: number | null;
}

/** A plain count in the reader's language. @/lib/format has no plain-number helper yet; Stat writes numbers the same way. */
const count = (value: number) => new Intl.NumberFormat(formatLocale() === "ko" ? "ko-KR" : "en-US").format(value);

/**
 * The detail under the answer, for exploring: where the revenue came from. Its rows add up to the
 * headline revenue, so it has no total row; the total is already the first number on the page.
 */
export function BreakdownTable({ rows }: { rows: CategoryRow[] }) {
  const title = sample({ en: "Revenue by category", ko: "카테고리별 매출" });
  // A change column only when the period has one to compare with; a column of dashes says nothing.
  const compares = rows.some((r) => r.previousRevenue !== undefined);
  const change = (row: CategoryRow) => {
    if (row.previousRevenue == null) return sample({ en: "New this period", ko: "이번 기간 첫 매출" });
    const diff = row.revenue - row.previousRevenue;
    if (diff === 0) return sample({ en: "No change", ko: "변화 없음" });
    return `${diff > 0 ? "+" : "−"}${formatMoney(Math.abs(diff))}`;
  };
  const sorted = [...rows].sort((a, b) => b.revenue - a.revenue);
  return (
    <Card>
      <CardHeader>
        <CardTitle headingLevel={2}>{title}</CardTitle>
        <CardDescription>{sample({ en: "Highest revenue first", ko: "매출이 많은 순서" })}</CardDescription>
      </CardHeader>
      <Table aria-label={title}>
        <TableHeader>
          <TableRow>
            <TableHead>{sample({ en: "Category", ko: "카테고리" })}</TableHead>
            <TableHead align="right">{sample({ en: "Revenue", ko: "매출" })}</TableHead>
            <TableHead align="right">{sample({ en: "Orders", ko: "주문 수" })}</TableHead>
            {compares && <TableHead align="right">{sample({ en: "Change in revenue", ko: "매출 변화" })}</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((row) => (
            <TableRow key={row.name}>
              <TableCell>{row.name}</TableCell>
              <TableCell align="right">{formatMoney(row.revenue)}</TableCell>
              <TableCell align="right">{count(row.orders)}</TableCell>
              {compares && <TableCell align="right">{change(row)}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
