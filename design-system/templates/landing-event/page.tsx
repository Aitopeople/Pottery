// The title's font. Imported by the page, so no other screen loads it.
import "@fontsource/black-han-sans";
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

/** A landing for one day, laid out as its poster: the title across the sheet over the print, the facts along the foot. */
export function LandingEventPage({ content: given }: LandingEventPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const { hero, details, steps, day } = content;
  return (
    <LandingFrame content={content}>
      <section className="relative isolate flex min-h-svh flex-col pt-3xl">
        <Container className="relative mt-xl">
          <Heading level={1} size="display-xl" className="max-w-full whitespace-pre-line">{hero.title}</Heading>
        </Container>
        {/* The print reaches up behind the title's last line: the sun rises into the words, and the ridges stay clear of them. */}
        <div className="relative -z-10 min-h-[min(20rem,40svh)] grow md:min-h-[min(15rem,22svh)]">
          <EffectCanvas poster="--color-surface" className="absolute inset-x-0 -top-[min(17vw,24svh,14rem)] bottom-0"><Overprint /></EffectCanvas>
        </div>
        <div className="py-xl">
          <Container className="grid grid-cols-1 items-end gap-xl lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="flex flex-col items-start gap-md">
              <Text size="lg" className="max-w-md">{hero.text}</Text>
              {hero.action && <LandingAction to={hero.action} size="lg" />}
            </div>
            <EventDetails details={details} />
          </Container>
        </div>
      </section>
      {steps && <PlateScene steps={steps} />}
      {day && <DayPlan day={day} />}
    </LandingFrame>
  );
}
