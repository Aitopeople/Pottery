import { useMemo } from "react";
import { Container } from "@/components/ui/container";
import { Overprint } from "@/components/ui/effects/overprint";
import { useFormat } from "@/components/ui/pottery-provider";
import { Heading, Text } from "@/components/ui/typography";
import { EffectCanvas } from "@/lib/effects";
import { LandingAction, LandingFrame } from "../shared/parts/LandingFrame";
import { contentIn } from "./content";
import { DayPlan } from "./parts/DayPlan";
import { EventDetails } from "./parts/EventDetails";
import { PlateScene } from "./parts/PlateScene";
import type { EventLandingContent } from "./parts/types";

export interface LandingEventPageProps {
  content?: EventLandingContent;
}

/** A landing for one day: what people will make, shown large, with the date, the place and the price beside it. */
export function LandingEventPage({ content: given }: LandingEventPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const { hero, details, steps, day } = content;
  return (
    <LandingFrame content={content}>
      <section className="relative flex min-h-svh flex-col pt-3xl pb-2xl">
        <Container className="mt-2xl flex grow flex-col gap-xl">
          <div className="relative z-10 flex flex-col items-start gap-lg">
            <Heading level={1} size="display-xl" className="max-w-full whitespace-pre-line">{hero.title}</Heading>
            <Text size="lg" className="max-w-sm lg:max-w-1/3">{hero.text}</Text>
            <LandingAction to={hero.action} size="lg" />
          </div>
          {/* From lg the print runs off the page on the right and below, like a sheet larger than the table. */}
          <div className="relative min-h-[21rem] grow lg:absolute lg:inset-y-0 lg:end-0 lg:w-3/5">
            <EffectCanvas poster="--color-surface" className="absolute inset-0"><Overprint /></EffectCanvas>
          </div>
          <div className="relative z-10 mt-auto lg:max-w-1/3"><EventDetails details={details} /></div>
        </Container>
      </section>
      <PlateScene steps={steps} />
      <DayPlan day={day} />
    </LandingFrame>
  );
}
