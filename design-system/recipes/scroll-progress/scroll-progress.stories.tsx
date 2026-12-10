import { sample } from "@/lib/sample";
import { ScrollProgress } from "./scroll-progress";

export default {
  title: "Recipes/Scroll progress",
  tags: ["immersive"],
};

const paragraph = sample({
  en: "Scroll this panel: the bar at its top fills as you go, driven by a CSS scroll timeline.",
  ko: "이 패널을 스크롤한다. 위쪽 막대가 CSS 스크롤 타임라인을 따라 차오른다.",
});

/** Inside a scrolling panel (`scroller="nearest"`), so the story shows the bar without scrolling the page. */
const Panel = (props: { motion?: "reduce" }) => (
  <div data-motion={props.motion} role="region" tabIndex={0} aria-label={sample({ en: "Article", ko: "글" })} className="h-64 w-full overflow-y-auto rounded-lg bg-surface-subtle">
    <ScrollProgress scroller="nearest" />
    <div className="flex flex-col gap-md p-md">
      {Array.from({ length: 12 }, (_, i) => (
        <p key={i} className="text-body-md text-fg">
          {paragraph}
        </p>
      ))}
    </div>
  </div>
);

export const Default = { render: () => <Panel /> };

/** Under reduced motion the bar stays: it follows the reader's own scrolling and never moves by itself. */
export const ReducedMotion = { render: () => <Panel motion="reduce" /> };
