import { useMemo } from "react";
import { Container } from "@/components/ui/container";
import { useFormat } from "@/components/ui/pottery-provider";
import { Heading, Text } from "@/components/ui/typography";
import { LandingFrame } from "../shared/parts/LandingFrame";
import { contentIn } from "./content";
import { LimitTable } from "./parts/LimitTable";
import { LiveDemo } from "./parts/LiveDemo";
import type { DemoLandingContent } from "./parts/types";

export interface LandingDemoPageProps {
  content?: DemoLandingContent;
}

/** A landing people try before they read: the product's one control works on the first screen. */
export function LandingDemoPage({ content: given }: LandingDemoPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const { hero, demo, limits } = content;
  return (
    <LandingFrame content={content}>
      <section className="flex min-h-svh flex-col pt-3xl pb-2xl">
        <Container className="relative z-10 mt-2xl flex flex-col gap-lg">
          <Heading level={1} size="display-xl" className="whitespace-pre-line">{hero.title}</Heading>
          <Text size="lg" tone="subtle" className="max-w-md">{hero.text}</Text>
        </Container>
        <LiveDemo key={demo.start} demo={demo} action={hero.action} />
      </section>
      {limits && <LimitTable limits={limits} />}
    </LandingFrame>
  );
}
