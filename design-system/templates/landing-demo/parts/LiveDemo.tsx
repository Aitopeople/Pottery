import { useState } from "react";
import { Container } from "@/components/ui/container";
import { LineWaves } from "@/components/ui/effects/line-waves";
import { useFormat } from "@/components/ui/pottery-provider";
import { Slider } from "@/components/ui/slider";
import { EffectCanvas } from "@/lib/effects";
import { LandingAction } from "../../shared/parts/LandingAction";
import type { LandingLink } from "../../shared/parts/landing";
import type { DemoLandingContent } from "./types";

const LINES = 12;
/** The first line is the voice; it stays when the others go. */
const colors = ["--color-glow-1", "--color-glow-2", "--color-glow-3"] as const;

/** The product's one control, working on the first screen. The page's action sits next to it. */
export function LiveDemo({ demo, action }: { demo: DemoLandingContent["demo"]; action?: LandingLink }) {
  const f = useFormat();
  const [cut, setCut] = useState(demo.start);
  const left = 1 - cut / 100;
  return (
    <>
      <div className="relative min-h-[16rem] grow">
        <EffectCanvas poster="--color-surface" className="absolute inset-x-0 -top-3xl bottom-0">
          <LineWaves colors={colors} count={Math.max(1, Math.round(LINES * left))} amplitude={0.35 + 0.4 * left} spread={0.5 * left} glow={0.95 - 0.7 * left} width={1.6} pull={0.25} speed={0.5} />
        </EffectCanvas>
      </div>
      <Container className="flex flex-col gap-md md:grid md:grid-cols-[auto_minmax(12rem,1fr)_auto] md:items-center md:gap-xl">
        <p className="text-body-md font-medium">{demo.value.before}<span className="text-heading-md font-bold tabular-nums">{f.number(cut)}</span>{demo.value.after}</p>
        <Slider aria-label={demo.label} value={cut} onValueChange={(value) => setCut(Array.isArray(value) ? value[0] : value)} min={0} max={100} />
        {action && <LandingAction to={action} size="lg" className="max-md:self-start" />}
      </Container>
    </>
  );
}
