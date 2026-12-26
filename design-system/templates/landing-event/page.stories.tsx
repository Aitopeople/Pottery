import { createFormat } from "@/lib/format";
import { sample } from "@/lib/sample";
import { contentIn } from "./content";
import { LandingEventPage } from "./page";

const content = contentIn(createFormat());

export default {
  title: "Templates/Landing event",
  component: LandingEventPage,
  tags: ["immersive"],
  args: { content },
};

export const Default = { tags: ["reflow"] };

const long = sample({ en: "Ground floor of the old textile mill, through the courtyard and past the bicycle shed", ko: "옛 방직 공장 1층, 마당을 지나 자전거 보관소 옆 두 번째 문" });
export const LongText = {
  tags: ["reflow", "narrow"],
  args: {
    content: {
      ...content,
      details: content.details.map((detail) => ({ ...detail, value: long })),
      day: { ...content.day, plan: content.day.plan.map((entry) => ({ ...entry, title: long })) },
    },
  },
};

export const ReducedMotion = {
  render: (args: React.ComponentProps<typeof LandingEventPage>) => <div data-motion="reduce"><LandingEventPage {...args} /></div>,
};
