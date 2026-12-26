import { useMemo, useState } from "react";
import { Container } from "@/components/ui/container";
import { useFormat } from "@/components/ui/pottery-provider";
import { NumberRoll } from "@/components/ui/recipes/number-roll";
import { Heading, Text } from "@/components/ui/typography";
import { LandingAction, LandingFrame } from "../shared/parts/LandingFrame";
import { contentIn } from "./content";
import { ReasonSum } from "./parts/ReasonSum";
import type { OutputLandingContent } from "./parts/types";
import { WorkSheet } from "./parts/WorkSheet";

export interface LandingOutputPageProps {
  content?: OutputLandingContent;
}

/** A landing whose lead is the product's own output: the number it gives, and the sheet the number stands on. */
export function LandingOutputPage({ content: given }: LandingOutputPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const [adjusted, setAdjusted] = useState(false);
  const { hero, sheet, reasons } = content;
  const lead = sheet.rows.find((row) => row.id === sheet.lead) ?? sheet.rows[0];
  return (
    <LandingFrame content={content}>
      <section className="flex min-h-svh flex-col pt-3xl pb-2xl">
        <Container className="mt-2xl grid grow grid-cols-1 items-center gap-2xl lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="flex min-w-0 flex-col items-start gap-lg">
            <Heading level={1} size="display-xl" className="whitespace-pre-line">
              {hero.title.before}
              {lead && <NumberRoll value={adjusted ? lead.adjusted : lead.quantity} live="polite" />}
              {hero.title.after}
            </Heading>
            <Text size="lg" tone="subtle" className="max-w-(--container-sm)">{hero.text}</Text>
            {hero.action && <LandingAction to={hero.action} size="lg" />}
          </div>
          <WorkSheet sheet={sheet} adjusted={adjusted} onAdjustedChange={setAdjusted} />
        </Container>
      </section>
      {reasons && <ReasonSum reasons={reasons} adjusted={adjusted} />}
    </LandingFrame>
  );
}
