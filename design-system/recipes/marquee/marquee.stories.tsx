import { sample } from "@/lib/sample";
import { Marquee } from "./marquee";

export default {
  title: "Recipes/Marquee",
  tags: ["immersive"],
};

/** Invented company names: a rail in a real page shows the customers' own logos, with their names as `alt`. */
const names = () =>
  sample({
    en: ["Lumenfold", "Orbitra", "Kestrela", "Saffrone", "Northgale", "Briarlane", "Quillmoor", "Vantorra"],
    ko: ["누리솔", "가람테크", "다온상회", "별하랩스", "솔빛에너지", "하람물산", "온새미로", "미리내"],
  });

const label = () => sample({ en: "Customers", ko: "고객사" });

/** A wordmark: a small token-coloured mark and the name. The mark is decorative; the name is the item. */
const Logo = ({ name }: { name: string }) => (
  <span className="flex items-center gap-xs text-heading-sm font-semibold text-fg-subtle">
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="text-primary">
      <rect x="2" y="2" width="16" height="16" rx="5" fill="currentColor" />
    </svg>
    {name}
  </span>
);

const Rail = (props: { motion?: "reduce"; reverse?: boolean; links?: boolean }) => (
  <section data-motion={props.motion} className="flex w-full max-w-(--container-lg) flex-col gap-md">
    <h2 className="text-center text-body-sm font-medium text-fg-subtle">{sample({ en: "Trusted by teams at", ko: "이런 팀이 쓰고 있다" })}</h2>
    <Marquee label={label()} reverse={props.reverse}>
      {names().map((name) =>
        props.links ? (
          <a key={name} href={`#${name}`} className="rounded-sm outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            <Logo name={name} />
          </a>
        ) : (
          <Logo key={name} name={name} />
        ),
      )}
    </Marquee>
  </section>
);

export const Default = { render: () => <Rail /> };

/** Moving toward the end of the line: right in left-to-right text, left in right-to-left text. */
export const Reverse = { render: () => <Rail reverse /> };

/** Tab reaches the pause toggle; Enter pauses the rail, and the toggle reads as pressed. */
export const Keyboard = {
  render: () => <Rail />,
  flow: () => [{ press: "Tab" }, { press: "Enter" }],
};

/** Logos that are links: focus inside the rail stops it and lays the list out flat, so the focused logo is in view. */
export const FocusedLink = {
  render: () => <Rail links />,
  flow: () => [{ press: "Tab" }, { press: "Tab" }],
};

/** Under `data-motion="reduce"` the rail is one static list that wraps: no copy, no pause toggle. */
export const ReducedMotion = { render: () => <Rail motion="reduce" /> };
