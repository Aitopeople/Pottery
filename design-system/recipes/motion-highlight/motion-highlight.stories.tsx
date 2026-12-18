import * as React from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { sample } from "@/lib/sample";
import { MotionHighlight, MotionHighlightIndicator } from "./motion-highlight";

export default {
  title: "Recipes/Motion highlight",
  tags: ["immersive"],
};

const periods = () =>
  sample({
    en: [
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
      { value: "month", label: "Month" },
      { value: "year", label: "Year" },
    ],
    ko: [
      { value: "day", label: "일" },
      { value: "week", label: "주" },
      { value: "month", label: "월" },
      { value: "year", label: "연" },
    ],
  });

const month = () => sample({ en: "Month", ko: "월" });

/**
 * A segmented period picker on Base UI's toggle group (arrow keys move between items, Enter or Space presses).
 * The raised surface marks the pressed item and slides to the next one, by click or by keyboard. The items
 * are Base UI's own `Toggle`: the design system's `ToggleGroupItem` has its own pressed and hover backgrounds,
 * which would show on the new item before the highlight arrives.
 */
function Periods(props: { motion?: "reduce"; speed?: "snappy" | "gentle" | "instant" }) {
  const [value, setValue] = React.useState(["week"]);
  return (
    <div data-motion={props.motion} className="flex flex-col items-start gap-sm">
      <p className="text-body-sm text-fg-subtle">{sample({ en: "Orders by period", ko: "기간별 주문" })}</p>
      <MotionHighlight value={value[0]} speed={props.speed}>
        <ToggleGroup
          value={value}
          onValueChange={(next) => next.length > 0 && setValue(next)}
          aria-label={sample({ en: "Period", ko: "기간" })}
          className="inline-flex items-center gap-3xs rounded-md border border-line bg-surface-subtle p-3xs"
        >
          {periods().map((p) => (
            <Toggle
              key={p.value}
              value={p.value}
              className="relative isolate inline-flex h-control-sm items-center justify-center rounded-md px-md text-body-sm font-medium text-fg-subtle outline-focus hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 data-pressed:text-fg"
            >
              <MotionHighlightIndicator value={p.value} className="rounded-md bg-surface shadow-sm" />
              {p.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </MotionHighlight>
    </div>
  );
}

const pages = () =>
  sample({
    en: [
      { id: "overview", label: "Overview" },
      { id: "orders", label: "Orders" },
      { id: "customers", label: "Customers" },
      { id: "reports", label: "Reports" },
    ],
    ko: [
      { id: "overview", label: "개요" },
      { id: "orders", label: "주문" },
      { id: "customers", label: "고객" },
      { id: "reports", label: "보고서" },
    ],
  });

/**
 * A side navigation whose highlight follows a mouse or pen over the links and keyboard focus between them,
 * and rests on the current page when both leave.
 */
function Nav(props: { motion?: "reduce" }) {
  return (
    <nav data-motion={props.motion} aria-label={sample({ en: "Sections", ko: "섹션" })} className="w-full max-w-(--container-sm)">
      <MotionHighlight value="orders" follow="pointer">
        <ul className="flex flex-col gap-3xs">
          {pages().map((p) => (
            <li key={p.id}>
              <a tabIndex={0}
                href={`#${p.id}`}
                aria-current={p.id === "orders" ? "page" : undefined}
                className="relative isolate flex h-control-md items-center rounded-md px-sm text-body-sm font-medium text-fg-subtle outline-focus aria-[current=page]:text-fg focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <MotionHighlightIndicator value={p.id} />
                {p.label}
              </a>
            </li>
          ))}
        </ul>
      </MotionHighlight>
    </nav>
  );
}

export const Default = { render: () => <Periods /> };

/** After a click on Month, the highlight has slid from Week to Month. */
export const Changed = {
  render: () => <Periods />,
  flow: () => [{ click: { role: "button", name: month() } }],
};

/** The same move from the keyboard: Tab into the group (Day), the arrow key to Week and Month, Enter. */
export const Keyboard = {
  render: () => <Periods />,
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "button", name: periods()[0].label } },
    { press: "ArrowRight" }, { press: "ArrowRight" }, { press: "Enter" },
    { expectFocus: { role: "button", name: month(), pressed: true } },
  ],
  flow: () => [{ press: "Tab" }, { press: "ArrowRight" }, { press: "ArrowRight" }, { press: "Enter" }],
};

/** `speed="instant"`, for a picker people switch many times a day: the highlight moves without sliding. */
export const Instant = {
  render: () => <Periods speed="instant" />,
  flow: () => [{ click: { role: "button", name: month() } }],
};

/** The highlight rests on the current page; Tab moves it to each link it focuses, with the same slide as a hover. */
export const FollowPointer = {
  render: () => <Nav />,
  flow: () => [{ press: "Tab" }, { press: "Tab" }, { press: "Tab" }],
};

/** Under `data-motion="reduce"` the highlight moves at once. */
export const ReducedMotion = {
  render: () => (
    <div className="flex flex-col gap-xl">
      <Periods motion="reduce" />
      <Nav motion="reduce" />
    </div>
  ),
  flow: () => [{ click: { role: "button", name: month() } }],
};
