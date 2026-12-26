import { StepCard } from "@/components/ui/recipes/scene-steps";
import { SceneLayer, SceneStage, SceneStep, SceneSteps, ScrollScene } from "@/components/ui/recipes/scroll-scene";
import { Heading, Text } from "@/components/ui/typography";
import type { MomentLandingContent } from "./types";
import { Water } from "./Water";

const WIDTH = 1160;
const HEIGHT = 600;
/** Where a point of the drawing falls once it is stretched over the stage. */
const at = (x: number, y: number) => ({ left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%` });

/**
 * What happens after the moment passes: a section through the ground, and water that rises behind the person as the
 * steps scroll by. The steps say everything the picture shows.
 */
export function RisingScene({ scene }: { scene: NonNullable<MomentLandingContent["scene"]> }) {
  const { steps, labels } = scene;
  return (
    <ScrollScene id="rising">
      <SceneStage>
        {/* On a narrow or tall screen the ground keeps to the lower part, so the steps pass above it. */}
        <div aria-hidden className="absolute inset-0 overflow-clip bg-surface">
          <div className="absolute bottom-0 left-1/2 aspect-29/15 h-1/2 min-w-full -translate-x-1/2 md:h-full md:max-h-[62.5vw]">
            <SceneLayer className="absolute inset-0" from={{ y: "100%" }} to={{ y: "57.5%" }}>
              <Water />
            </SceneLayer>
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
              <path d="M0,601 L0,600 C180,590 300,520 390,420 C440,362 480,330 530,330 C590,330 600,380 640,470 C662,518 690,525 720,480 C790,360 900,170 1160,120 L1160,601 Z" className="fill-surface-muted" />
            </svg>
            <div className="absolute" style={at(530, 330)}>
              <p className="absolute bottom-0 flex w-max -translate-x-1/2 flex-col items-center gap-2xs text-body-md font-semibold">
                {labels.here}
                <span className="h-3xl w-px bg-fg" />
              </p>
              <span className="absolute size-icon-md -translate-1/2 rounded-max bg-fg ring-4 ring-surface" />
            </div>
            <span className="absolute w-max -translate-x-1/2 text-body-sm" style={at(679, 540)}>{labels.channel}</span>
            <span className="absolute w-max text-body-md font-semibold max-md:hidden" style={at(905, 312)}>{labels.shore}</span>
          </div>
        </div>
      </SceneStage>
      <SceneSteps className="md:w-2/5">
        {steps.map((step) => (
          <SceneStep key={step.id} id={step.id}>
            <StepCard>
              <p className="text-display-lg font-bold text-primary-fg tabular-nums">{step.time}</p>
              <Heading size="lg">{step.title}</Heading>
              <Text tone="subtle">{step.text}</Text>
            </StepCard>
          </SceneStep>
        ))}
      </SceneSteps>
    </ScrollScene>
  );
}
