import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";
import { SpotlightCard } from "./spotlight-card";

export default {
  title: "Recipes/Spotlight card",
  tags: ["immersive"],
};

const plans = () =>
  sample({
    en: [
      { name: "Starter", price: "Free", body: "One project, the default design system and Drift in your editor." },
      { name: "Team", price: "$12 / seat", body: "Shared design systems, verify in CI and review records." },
      { name: "Company", price: "Talk to us", body: "Single sign-on, audit logs and a design system per brand." },
    ],
    ko: [
      { name: "스타터", price: "무료", body: "프로젝트 하나, 기본 디자인 시스템, 편집기 안의 Drift." },
      { name: "팀", price: "좌석당 12,000원", body: "공유 디자인 시스템, CI의 verify, 리뷰 기록." },
      { name: "기업", price: "문의", body: "통합 로그인, 감사 로그, 브랜드마다 디자인 시스템." },
    ],
  });

const choose = (name: string) => sample({ en: `Choose ${name}`, ko: `${name} 선택` });

/** Pricing cards: move a mouse across one and its surface and border light up under the pointer. */
const Grid = (props: { motion?: "reduce" }) => (
  <div data-motion={props.motion} className="grid w-full max-w-(--container-lg) gap-lg md:grid-cols-3">
    {plans().map((p) => (
      <SpotlightCard key={p.name} className="flex flex-col gap-md">
        <h3 className="text-heading-sm font-semibold text-fg">{p.name}</h3>
        <p className="text-heading-md font-bold text-fg">{p.price}</p>
        <p className="text-body-md text-fg-subtle">{p.body}</p>
        <Button variant="secondary" className="mt-auto">
          {choose(p.name)}
        </Button>
      </SpotlightCard>
    ))}
  </div>
);

export const Default = { render: () => <Grid /> };

/** Moving the pointer to a card's button lights that card around the pointer. */
export const Pointer = {
  render: () => <Grid />,
  flow: () => [{ click: { role: "button", name: choose(plans()[1].name) } }],
};

/** Keyboard focus inside a card lights its border from the centre, as hover does. */
export const Keyboard = {
  render: () => <Grid />,
  keyboardFlow: () => plans().flatMap(item => [
    { press: "Tab" }, { expectFocus: { role: "button", name: choose(item.name) } },
  ]),
  flow: () => [{ press: "Tab" }, { press: "Tab" }],
};

/**
 * Under `data-motion="reduce"` the light still follows the pointer: nothing moves on its own or changes
 * place, it only brightens where the pointer already is.
 */
export const ReducedMotion = { render: () => <Grid motion="reduce" /> };
