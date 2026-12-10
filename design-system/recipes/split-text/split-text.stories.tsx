import { sample } from "@/lib/sample";
import { SplitText } from "./split-text";

export default {
  title: "Recipes/Split text",
  tags: ["immersive"],
};

const sections = () =>
  sample({
    en: [
      { heading: "Every colour comes from a token, in light and dark.", body: "Change the token and every screen follows: no hunting for hex codes." },
      { heading: "Checked in a real browser before anyone sees it.", body: "Four viewports, both colour schemes and reduced motion, on every story." },
      { heading: "Korean that reads like Korean, not a translation.", body: "Numbers, dates and particles follow Korean conventions." },
    ],
    ko: [
      { heading: "모든 색은 라이트와 다크 모두 토큰에서 나온다.", body: "토큰을 바꾸면 모든 화면이 따라온다. 색 코드를 찾아다닐 일이 없다." },
      { heading: "누가 보기 전에 실제 브라우저에서 확인한다.", body: "모든 스토리를 네 가지 뷰포트, 두 색 구성, 동작 줄이기에서 그린다." },
      { heading: "번역 같지 않고 한국어처럼 읽히는 한국어.", body: "숫자, 날짜, 조사가 한국어의 관례를 따른다." },
    ],
  });

const locale = () => sample({ en: "en", ko: "ko" });

/**
 * The first screen's heading is plain text: it is what the page says before anyone scrolls. The section
 * headings below rise word by word (Korean: 어절 by 어절) as each scrolls into view.
 */
const Page = (props: { motion?: "reduce"; by?: "word" | "grapheme" }) => (
  <div data-motion={props.motion} className="flex w-full max-w-(--container-md) flex-col gap-3xl">
    <header className="flex flex-col gap-md py-3xl">
      <h2 className="text-display-md font-bold text-fg">{sample({ en: "A design system that checks itself", ko: "스스로 확인하는 디자인 시스템" })}</h2>
      <p className="text-body-lg text-fg-subtle">{sample({ en: "Scroll down: each section heading rises into place as it enters.", ko: "아래로 스크롤한다. 섹션 제목이 들어오면서 제자리로 떠오른다." })}</p>
    </header>
    {sections().map((s) => (
      <section key={s.heading} className="flex flex-col gap-sm">
        <SplitText as="h3" text={s.heading} by={props.by} locale={locale()} className="text-heading-lg font-bold text-fg" />
        <p className="text-body-md text-fg-subtle">{s.body}</p>
      </section>
    ))}
  </div>
);

export const Default = { render: () => <Page /> };

/** Scrolled halfway and to the end: the headings that entered have risen into place and stay. */
export const Scroll = {
  render: () => <Page />,
  flow: () => [{ scroll: { to: { progress: 0.5 } } }, { scroll: { to: "bottom" } }],
};

/** Grapheme by grapheme (Hangul syllables, letters); a word's graphemes stay on one line. */
export const Graphemes = {
  render: () => <Page by="grapheme" />,
  flow: () => [{ scroll: { to: "bottom" } }],
};

/** Under `data-motion="reduce"` every heading is whole and in place from the start. */
export const ReducedMotion = { render: () => <Page motion="reduce" /> };
