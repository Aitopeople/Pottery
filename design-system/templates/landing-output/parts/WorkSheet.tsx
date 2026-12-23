import { useId } from "react";
import { Card } from "@/components/ui/card";
import { NumberRoll } from "@/components/ui/recipes/number-roll";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Heading, Text } from "@/components/ui/typography";
import type { OutputLandingContent } from "./types";

/** The real sheet, set to be read from across a room, with the one switch that changes its numbers. */
export function WorkSheet({ sheet, adjusted, onAdjustedChange }: { sheet: OutputLandingContent["sheet"]; adjusted: boolean; onAdjustedChange: (on: boolean) => void }) {
  const id = useId();
  return (
    <Card className="gap-lg">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="min-w-0">
          <Heading level={2} size="lg" id={`${id}-title`}>{sheet.title}</Heading>
          <Text size="sm" tone="subtle">{sheet.note}</Text>
        </div>
        <label htmlFor={id} className="flex min-h-touch items-center gap-sm text-body-md font-medium">
          <Switch id={id} size="lg" checked={adjusted} onCheckedChange={onAdjustedChange} />
          {sheet.adjust}
        </label>
      </div>
      <Table aria-labelledby={`${id}-title`}>
        <TableHeader>
          <TableRow>
            <TableHead>{sheet.columns.name}</TableHead>
            <TableHead>{sheet.columns.start}</TableHead>
            <TableHead align="right">{sheet.columns.quantity}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sheet.rows.map((row) => (
            <TableRow key={row.id} selected={row.id === sheet.lead}>
              <TableCell><span className="text-body-lg font-semibold md:text-heading-md">{row.name}</span></TableCell>
              <TableCell><span className="text-body-md text-fg-subtle tabular-nums md:text-body-lg">{row.start}</span></TableCell>
              <TableCell align="right"><span className="inline-block min-w-max text-heading-lg font-bold md:text-display-lg"><NumberRoll value={adjusted ? row.adjusted : row.quantity} /></span></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
