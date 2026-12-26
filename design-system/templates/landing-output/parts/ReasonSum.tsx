import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { useFormat } from "@/components/ui/pottery-provider";
import { NumberRoll } from "@/components/ui/recipes/number-roll";
import { ScrollReveal } from "@/components/ui/recipes/scroll-reveal";
import { Heading, Text } from "@/components/ui/typography";
import type { OutputLandingContent } from "./types";

function Term({ label, note, children }: { label: string; note: string; children: ReactNode }) {
  return (
    <li className="min-w-0 border-t-2 border-fg pt-md md:pe-lg">
      <ScrollReveal className="flex flex-col gap-xs">
        <p className="text-body-md font-semibold">{label}</p>
        <p className="text-display-xl font-bold tabular-nums">{children}</p>
        <Text size="sm" tone="subtle">{note}</Text>
      </ScrollReveal>
    </li>
  );
}

/** The sum behind the headline's number, one term at a time, left to right. */
export function ReasonSum({ reasons, adjusted }: { reasons: NonNullable<OutputLandingContent["reasons"]>; adjusted: boolean }) {
  const f = useFormat();
  const { base, changes, adjustment, result, title } = reasons;
  const total = changes.reduce((sum, change) => sum + change.value, base.value) + (adjusted ? adjustment.value : 0);
  const signed = (value: number) => (value > 0 ? "+" : value < 0 ? "−" : "") + f.number(Math.abs(value));
  return (
    <section className="bg-surface-raised py-section">
      <Container className="flex flex-col gap-2xl">
        <Heading size="display-lg" className="max-w-(--container-md) whitespace-pre-line">{title.before}{f.number(total)}{title.after}</Heading>
        <ol className="grid gap-xl md:auto-cols-fr md:grid-flow-col md:gap-0">
          <Term label={base.label} note={base.note}>{f.number(base.value)}</Term>
          {changes.map((change) => <Term key={change.label} label={change.label} note={change.note}>{signed(change.value)}</Term>)}
          <Term label={adjustment.label} note={adjusted ? adjustment.note : adjustment.offNote}>{signed(adjusted ? adjustment.value : 0)}</Term>
          <li className="min-w-0 rounded-lg bg-surface p-lg">
            <ScrollReveal className="flex flex-col gap-xs">
              <p className="text-body-md font-semibold">{result.label}</p>
              <p className="text-display-xl font-bold"><NumberRoll value={total} />{result.unit}</p>
              <Text size="sm" tone="subtle">{result.note}</Text>
            </ScrollReveal>
          </li>
        </ol>
      </Container>
    </section>
  );
}
