import { sample } from "@/lib/sample";
import { TextScrub } from "./scene-text-scrub";

export default {
  title: "Recipes/Scene: text scrub",
  tags: ["immersive"],
};

const sentence = () =>
  sample({
    en: "We make tools for people who make things, and we make them to last.",
    ko: "우리는 무언가를 만드는 사람들을 위한 도구를 만들고, 오래 쓰도록 만든다.",
  });

const Scene = () => (
  <div className="bg-surface">
    <TextScrub id="manifesto" text={sentence()} textClassName="md:w-3/5" />
    <div className="flex justify-center p-lg">
      <a tabIndex={0} href="#about" className="text-body-lg text-primary underline">
        {sample({ en: "About us", ko: "회사 소개" })}
      </a>
    </div>
  </div>
);

export const Default = { render: () => <Scene /> };

/** Scrolled through: the words turn from the muted token to the text token, one after another. */
export const Scrolled = {
  render: () => <Scene />,
  flow: () => [
    { scroll: { to: { progress: 0 } } },
    { scroll: { to: { progress: 0.25 } } },
    { scroll: { to: { progress: 0.5 } } },
    { scroll: { to: { progress: 0.75 } } },
    { scroll: { to: { progress: 1 } } },
  ],
};

/** Keyboard scrolling drives the scene (Page Down, Space, End); Tab then reaches the link after it. */
export const Keyboard = {
  render: () => <Scene />,
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "link", name: sample({ en: "About us", ko: "회사 소개" }) } },
  ],
  flow: () => [{ scroll: { to: { progress: 0.5 }, by: "keyboard" } }, { press: "Tab" }],
};

/** Reduced motion: the whole sentence in the text token at once. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Scene />
    </div>
  ),
};
