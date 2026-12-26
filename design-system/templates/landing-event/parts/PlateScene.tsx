import { Overprint } from "@/components/ui/effects/overprint";
import { StepCard, StepScene, useStepBinding } from "@/components/ui/recipes/scene-steps";
import { SceneStep } from "@/components/ui/recipes/scroll-scene";
import { Heading, Text } from "@/components/ui/typography";
import { EffectCanvas } from "@/lib/effects";
import type { EventLandingContent } from "./types";

function Print({ steps }: { steps: NonNullable<EventLandingContent["steps"]> }) {
  return (
    // On a narrow screen the print keeps to the top, so a step in the middle does not cover it.
    <EffectCanvas scene="plates" poster="--color-surface" className="absolute inset-x-0 top-0 h-2/5 md:inset-y-0 md:my-auto md:h-full md:max-h-[62.5vw]">
      <Overprint second={useStepBinding(steps.map((step) => step.second))} slip={useStepBinding(steps.map((step) => step.slip))} />
    </EffectCanvas>
  );
}

/** The making of the picture on the first screen: each step prints a little more of it. */
export function PlateScene({ steps }: { steps: NonNullable<EventLandingContent["steps"]> }) {
  return (
    <StepScene id="plates" visual={<Print steps={steps} />}>
      {steps.map((step) => (
        <SceneStep key={step.id} id={step.id}>
          <StepCard>
            <p className="text-body-md font-semibold text-primary-fg">{step.label}</p>
            <Heading size="display">{step.title}</Heading>
            <Text size="lg" tone="subtle">{step.text}</Text>
          </StepCard>
        </SceneStep>
      ))}
    </StepScene>
  );
}
