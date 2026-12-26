import { createFormat } from "@/lib/format";
import { sample } from "@/lib/sample";
import { contentIn } from "./content";
import { LandingDemoPage } from "./page";

const content = contentIn(createFormat());

export default {
  title: "Templates/Landing demo",
  component: LandingDemoPage,
  tags: ["immersive"],
  args: { content },
};

export const Default = { tags: ["reflow"] };

export const VoiceOnly = { args: { content: { ...content, demo: { ...content.demo, start: 100 } } } };

const long = sample({ en: "The espresso machine two seats away, steaming milk", ko: "두 자리 건너에서 우유를 데우는 에스프레소 기계" });
export const LongText = {
  tags: ["reflow", "narrow"],
  args: {
    content: {
      ...content,
      demo: { ...content.demo, value: { ...content.demo.value, before: `${long} ` } },
      limits: { ...content.limits, rows: content.limits.rows.map((row) => ({ ...row, name: long })) },
    },
  },
};

export const ReducedMotion = {
  render: (args: React.ComponentProps<typeof LandingDemoPage>) => <div data-motion="reduce"><LandingDemoPage {...args} /></div>,
};
