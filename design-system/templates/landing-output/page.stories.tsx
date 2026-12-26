import { createFormat } from "@/lib/format";
import { sample } from "@/lib/sample";
import { contentIn } from "./content";
import { LandingOutputPage } from "./page";

const content = contentIn(createFormat());

export default {
  title: "Templates/Landing output",
  component: LandingOutputPage,
  tags: ["immersive"],
  args: { content },
};

export const Default = { tags: ["reflow"] };

export const AdjustmentOn = {
  flow: () => [{ click: { role: "switch", name: content.sheet.adjust } }],
};

const long = sample({ en: "Sourdough with toasted walnut and dried fig", ko: "구운 호두와 말린 무화과를 넣은 천연 발효빵" });
export const LongText = {
  tags: ["reflow", "narrow"],
  args: {
    content: {
      ...content,
      sheet: { ...content.sheet, rows: content.sheet.rows.map((row, i) => (i < 2 ? { ...row, name: long, quantity: row.quantity + 1200, adjusted: row.adjusted + 1200 } : row)) },
      reasons: { ...content.reasons, base: { ...content.reasons.base, label: long, value: content.reasons.base.value + 1200 } },
    },
  },
};

export const ReducedMotion = {
  render: (args: React.ComponentProps<typeof LandingOutputPage>) => <div data-motion="reduce"><LandingOutputPage {...args} /></div>,
};
