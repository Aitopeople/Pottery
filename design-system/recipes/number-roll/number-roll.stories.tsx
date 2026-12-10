import * as React from "react";
import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";
import { NumberRoll } from "./number-roll";

export default {
  title: "Recipes/Number roll",
  tags: ["immersive"],
};

const STEPS = [1284500, 1312900, 1290400, 1377250];

const next = () => sample({ en: "Next month", ko: "다음 달" });

/**
 * Monthly revenue in a dashboard card. The first render is still; "Next month" changes the value and only
 * the digits that changed roll. Compact (만/억 in Korean) and money formats beside it.
 */
function Kpi(props: { motion?: "reduce" }) {
  const [step, setStep] = React.useState(0);
  const value = STEPS[step % STEPS.length];
  return (
    <div data-motion={props.motion} className="flex w-full max-w-(--container-sm) flex-col gap-md rounded-lg border border-line bg-surface p-lg">
      <dl className="grid gap-md sm:grid-cols-2">
        <div className="flex flex-col gap-2xs">
          <dt className="text-body-sm text-fg-subtle">{sample({ en: "Revenue", ko: "매출" })}</dt>
          <dd className="text-heading-lg font-bold text-fg">
            <NumberRoll value={value} format="money" />
          </dd>
        </div>
        <div className="flex flex-col gap-2xs">
          <dt className="text-body-sm text-fg-subtle">{sample({ en: "Visitors", ko: "방문자" })}</dt>
          <dd className="text-heading-lg font-bold text-fg">
            <NumberRoll value={value * 37} format="compact" />
          </dd>
        </div>
      </dl>
      <Button variant="secondary" className="self-start" onClick={() => setStep((s) => s + 1)}>
        {next()}
      </Button>
    </div>
  );
}

export const Default = { render: () => <Kpi /> };

/** After "Next month", the changed digits have rolled to the new value. */
export const Changed = {
  render: () => <Kpi />,
  flow: () => [{ click: { role: "button", name: next() } }],
};

/** The same change from the keyboard: Tab to the button, Enter. */
export const Keyboard = {
  render: () => <Kpi />,
  flow: () => [{ press: "Tab" }, { press: "Enter" }],
};

/** Under `data-motion="reduce"` the new value is there at once. */
export const ReducedMotion = {
  render: () => <Kpi motion="reduce" />,
  flow: () => [{ click: { role: "button", name: next() } }],
};
