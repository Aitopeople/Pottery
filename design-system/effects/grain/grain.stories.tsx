import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import { Grain } from "./grain";

// Decorative panels: grain is a texture, seen best with nothing on top of it.
export default {
  title: "Effects/Grain",
  tags: ["immersive"],
};

/** The default amount over a muted surface: the canvas has nothing below, so grain draws over the page. */
export const Default = {
  render: () => (
    <div className="relative h-[16rem] w-full rounded-lg bg-surface-muted">
      <StudyCanvas className="absolute inset-0">
        <Grain />
      </StudyCanvas>
    </div>
  ),
};

/** The top of the range, on the inverse surface, where grain shows most. */
export const Strong = {
  render: () => (
    <div className="relative h-[16rem] w-full rounded-lg bg-surface-inverse">
      <StudyCanvas className="absolute inset-0">
        <Grain amount={0.3} />
      </StudyCanvas>
    </div>
  ),
};

/** Grain that builds up as the canvas passes through the viewport: faint as it enters, heavy as it leaves. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <div className="relative h-[16rem] w-full rounded-lg bg-surface-muted">
        <StudyCanvas className="absolute inset-0">
          <Grain amount={{ bind: "scroll", to: [0.04, 0.24] }} />
        </StudyCanvas>
      </div>
    </ScrollStudy>
  ),
};

/** Under reduced motion the grain holds still: the canvas shows its still frame and runs no frame loop. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce" className="relative h-[16rem] w-full rounded-lg bg-surface-muted">
      <StudyCanvas className="absolute inset-0">
        <Grain />
      </StudyCanvas>
    </div>
  ),
};
