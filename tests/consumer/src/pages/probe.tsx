import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { sample } from "@/lib/sample";
import { formatLocale } from "@/lib/format";

export const label = (en: string, ko: string) => formatLocale() === "ko" ? ko : sample({ en, ko });

// A transitive table dependency and a keyboard/touch target for the verifier.
export function Probe() {
  return <Table aria-label={label("Items", "항목")}><TableBody><TableRow>
    <TableCell>A</TableCell>
    <TableCell><DropdownMenu>
      <DropdownMenuTrigger render={<Button />}>{label("Actions", "작업")}</DropdownMenuTrigger>
      <DropdownMenuContent><DropdownMenuItem>{label("View", "보기")}</DropdownMenuItem></DropdownMenuContent>
    </DropdownMenu></TableCell>
  </TableRow></TableBody></Table>;
}
