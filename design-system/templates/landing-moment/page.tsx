// The title's font. Imported by the page, so no other screen loads it.
import "@fontsource-variable/hahmlet";
import { useMemo } from "react";
import { Container } from "@/components/ui/container";
import { useFormat } from "@/components/ui/pottery-provider";
import { Heading, Text } from "@/components/ui/typography";
import { LandingAction, LandingFrame } from "../shared/parts/LandingFrame";
import { contentIn } from "./content";
import { MomentChart } from "./parts/MomentChart";
import { RisingScene } from "./parts/RisingScene";
import type { MomentLandingContent } from "./parts/types";
import { WeekList } from "./parts/WeekList";

export interface LandingMomentPageProps {
  content?: MomentLandingContent;
}

/** A landing about one moment: the headline stands in the dip of the curve that decides it. */
export function LandingMomentPage({ content: given }: LandingMomentPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const { hero, chart, scene, week } = content;
  return (
    <LandingFrame content={content}>
      <section className="relative isolate flex min-h-[max(42rem,100svh)] flex-col gap-xl pt-3xl md:text-center">
        <Container className="mt-xl flex flex-col items-start gap-lg md:items-center">
          <Heading level={1} size="display-xl" className="max-w-full whitespace-pre-line">{hero.title}</Heading>
          <Text size="lg" tone="subtle" className="max-w-sm md:text-balance">{hero.text}</Text>
          {hero.action && <LandingAction to={hero.action} size="lg" />}
        </Container>
        <MomentChart chart={chart} />
      </section>
      {scene && <RisingScene scene={scene} />}
      {week && <WeekList week={week} />}
    </LandingFrame>
  );
}
