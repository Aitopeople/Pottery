import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";
import { ScrollReveal } from "./scroll-reveal";

export default {
  title: "Recipes/Scroll reveal",
  tags: ["immersive"],
};

const features = () =>
  sample({
    en: [
      { title: "Tokens first", body: "Colors, spacing and motion come from one token set, in light and dark." },
      { title: "Checked in a browser", body: "Every story is drawn at four viewports, with contrast and keyboard checks." },
      { title: "Korean from day one", body: "Numbers, dates and particles read the way Korean readers expect." },
      { title: "Reduced motion as a layout", body: "Under reduced motion every reveal is already in place." },
      { title: "No scroll-jacking", body: "Native scrolling only: the wheel, the keyboard and Tab keep working." },
      { title: "Small by default", body: "The reveal is one CSS rule. There is no script to download." },
    ],
    ko: [
      { title: "토큰이 먼저", body: "색, 간격, 모션이 라이트와 다크 모두 하나의 토큰 세트에서 나온다." },
      { title: "브라우저에서 확인", body: "모든 스토리를 네 가지 뷰포트에서 그리고 대비와 키보드를 확인한다." },
      { title: "처음부터 한국어", body: "숫자, 날짜, 조사를 한국어 독자가 기대하는 대로 쓴다." },
      { title: "동작 줄이기는 레이아웃", body: "동작 줄이기에서는 모든 등장 요소가 이미 제자리에 있다." },
      { title: "스크롤을 빼앗지 않는다", body: "네이티브 스크롤만 쓴다. 휠, 키보드, Tab이 그대로 동작한다." },
      { title: "기본은 가볍게", body: "등장 효과는 CSS 규칙 하나다. 내려받을 스크립트가 없다." },
    ],
  });

const readAbout = (title: string) => sample({ en: `Read about ${title}`, ko: `${title} 자세히 보기` });

/**
 * A short intro, then feature cards that reveal as the page scrolls. The intro is
 * not wrapped: the first screen is what the page says before anyone scrolls.
 */
const Page = (props: { motion?: "reduce" }) => (
  <div data-motion={props.motion} className="flex w-full max-w-(--container-md) flex-col gap-2xl">
    <header className="flex flex-col gap-md py-3xl">
      <h2 className="text-display-md font-bold text-fg">{sample({ en: "Built to be read", ko: "읽히도록 만들었다" })}</h2>
      <p className="text-body-lg text-fg-subtle">
        {sample({ en: "Scroll down: each card fades and lifts into place as it enters, then stays.", ko: "아래로 스크롤한다. 카드가 들어올 때마다 떠오르며 나타나고 그대로 머문다." })}
      </p>
    </header>
    <ul className="flex flex-col gap-lg">
      {features().map((f) => (
        <ScrollReveal as="li" key={f.title} className="flex flex-col items-start gap-sm rounded-lg border border-line bg-surface p-lg shadow-sm">
          <h3 className="text-heading-sm font-semibold text-fg">{f.title}</h3>
          <p className="text-body-md text-fg-subtle">{f.body}</p>
          <Button variant="ghost" size="sm">
            {readAbout(f.title)}
          </Button>
        </ScrollReveal>
      ))}
    </ul>
  </div>
);

export const Default = { render: () => <Page /> };

/** The page scrolled halfway and to the end: every card that is fully in view is fully revealed. */
export const Scroll = {
  render: () => <Page />,
  flow: () => [{ scroll: { to: { progress: 0.5 } } }, { scroll: { to: "bottom" } }],
};

/**
 * Tab moves to the cards' buttons; the browser scrolls each into view just enough, and the range ends as
 * the card is fully in view, so the focused card is never half transparent.
 */
export const Keyboard = {
  render: () => <Page />,
  keyboardFlow: () => features().flatMap(item => [
    { press: "Tab" }, { expectFocus: { role: "button", name: readAbout(item.title) } },
  ]),
  flow: () => [{ press: "Tab" }, { press: "Tab" }, { press: "Tab" }, { press: "Tab" }],
};

/** Under `data-motion="reduce"` the reveal tokens are `opacity: 1` and `0px`: every card is in place. */
export const ReducedMotion = { render: () => <Page motion="reduce" /> };
