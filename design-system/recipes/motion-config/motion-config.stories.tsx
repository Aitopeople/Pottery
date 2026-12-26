import * as React from "react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { spring } from "@/lib/motion";
import { sample } from "@/lib/sample";
import { PotteryMotionConfig } from "./motion-config";

export default {
  title: "Recipes/Motion config",
  tags: ["immersive"],
};

const move = () => sample({ en: "Move the card", ko: "카드 옮기기" });

/**
 * A card that slides to the other end of its track when the button is pressed. Under reduced motion the
 * config turns Motion's transform animations off: the card is at its new place at once.
 */
function Demo(props: { motion?: "reduce" }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [end, setEnd] = React.useState(false);
  return (
    <div ref={ref} data-motion={props.motion} className="flex w-full max-w-(--container-md) flex-col gap-md">
      <PotteryMotionConfig scope={ref} transition={spring.gentle}>
        <div className="flex rounded-lg bg-surface-subtle p-xs" style={{ justifyContent: end ? "flex-end" : "flex-start" }}>
          <motion.div layout className="rounded-md bg-primary px-md py-sm text-body-sm font-medium text-on-primary">
            {sample({ en: "Card", ko: "카드" })}
          </motion.div>
        </div>
      </PotteryMotionConfig>
      <Button variant="secondary" onClick={() => setEnd((v) => !v)}>
        {move()}
      </Button>
    </div>
  );
}

export const Default = { render: () => <Demo /> };

/** Pressing the button moves the card; with the keyboard, Tab to the button and press Enter. */
export const Keyboard = {
  render: () => <Demo />,
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "button", name: move() } },
    { press: "Enter" }, { expectFocus: { role: "button", name: move() } },
  ],
  flow: () => [{ press: "Tab" }, { press: "Enter" }],
};

/** Under `data-motion="reduce"` the card jumps to its new place: Motion's layout animation is off. */
export const ReducedMotion = {
  render: () => <Demo motion="reduce" />,
  flow: () => [{ click: { role: "button", name: move() } }],
};
