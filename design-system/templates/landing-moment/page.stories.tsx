import { createFormat } from "@/lib/format";
import { sample } from "@/lib/sample";
import { contentIn } from "./content";
import { LandingMomentPage } from "./page";

const content = contentIn(createFormat());

export default {
  title: "Templates/Landing moment",
  component: LandingMomentPage,
  tags: ["immersive"],
  args: { content },
};

export const Default = { tags: ["reflow"] };

const place = sample({ en: "North flats of Sol Island, by the old salt works", ko: "솔섬 북쪽 옛 염전 옆 갯벌 체험장 입구" });
export const LongText = {
  tags: ["reflow", "narrow"],
  args: {
    content: {
      ...content,
      scene: { ...content.scene, steps: content.scene.steps.map((step) => ({ ...step, title: `${step.title} ${step.title}` })) },
      week: { ...content.week, days: content.week.days.map((day) => ({ ...day, place })) },
    },
  },
};

export const ReducedMotion = {
  render: (args: React.ComponentProps<typeof LandingMomentPage>) => <div data-motion="reduce"><LandingMomentPage {...args} /></div>,
};
