import { useId } from "react";
import { Container } from "@/components/ui/container";
import { ScrollReveal } from "@/components/ui/recipes/scroll-reveal";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Heading, Text } from "@/components/ui/typography";
import type { DemoLandingContent } from "./types";

/** What the demo leaves out, said plainly: what goes, what stays and what only gets quieter. */
export function LimitTable({ limits }: { limits: NonNullable<DemoLandingContent["limits"]> }) {
  const id = useId();
  return (
    <section className="bg-surface-raised py-section">
      <Container className="grid grid-cols-1 gap-2xl md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col gap-md">
          <Heading size="display-lg" id={id} className="whitespace-pre-line">{limits.title}</Heading>
          <Text size="lg" tone="subtle" className="max-w-(--container-sm)">{limits.text}</Text>
        </div>
        <ScrollReveal>
          <Table aria-labelledby={id}>
            <TableHeader>
              <TableRow>
                <TableHead>{limits.columns.name}</TableHead>
                <TableHead align="right">{limits.columns.level}</TableHead>
                <TableHead align="right">{limits.columns.result}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {limits.rows.map((row) => (
                <TableRow key={row.id} selected={row.id === limits.kept}>
                  <TableCell><span className="text-body-md font-semibold md:text-body-lg">{row.name}</span></TableCell>
                  <TableCell align="right"><span className="text-body-md whitespace-nowrap text-fg-subtle tabular-nums md:text-body-lg">{row.level}</span></TableCell>
                  <TableCell align="right"><span className="text-body-md font-semibold md:text-body-lg">{row.result}</span></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollReveal>
      </Container>
    </section>
  );
}
