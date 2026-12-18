import { sample } from "@/lib/sample";
import { ParallaxDepth } from "./parallax-depth";

export default {
  title: "Recipes/Parallax depth",
  tags: ["immersive"],
};

/** Decorative shapes in token colors: they mean nothing, so they are hidden from assistive technology. */
const Shapes = (props: { tone: "back" | "middle" | "front" }) => {
  if (props.tone === "back") return <div className="absolute top-1/6 left-1/6 aspect-square w-2/5 rounded-full bg-primary-subtle" />;
  if (props.tone === "middle") return <div className="absolute top-1/2 right-1/6 aspect-square w-1/4 rounded-full bg-info-subtle" />;
  return <div className="absolute bottom-1/6 left-1/3 aspect-square w-1/6 rounded-full bg-success-subtle" />;
};

const Section = () => (
  <ParallaxDepth id="depth" back={<Shapes tone="back" />} middle={<Shapes tone="middle" />} front={<Shapes tone="front" />}>
    <div className="flex min-h-svh flex-col items-center justify-center gap-sm p-xl text-center">
      <h2 className="text-display-md text-fg">{sample({ en: "Depth without distraction", ko: "산만하지 않은 깊이" })}</h2>
      <p className="text-body-lg text-fg-subtle">{sample({ en: "Shapes drift at their own pace; the words stay put.", ko: "도형은 저마다의 속도로 흐르고, 글은 제자리에 있다." })}</p>
      <a tabIndex={0} href="#depth" className="text-body-md text-primary underline">
        {sample({ en: "Read more", ko: "더 읽기" })}
      </a>
    </div>
  </ParallaxDepth>
);

/** With room above and below, so the section passes through the viewport. */
const Page = () => (
  <div className="flex flex-col bg-surface">
    <div className="h-[16rem]" />
    <Section />
    <div className="h-[16rem]" />
  </div>
);

export const Default = { render: () => <Page /> };

/** Scrolled through: the far shape moves least, the near one most; the text does not move. */
export const Scrolled = {
  render: () => <Page />,
  flow: () => [
    { scroll: { to: { progress: 0 } } },
    { scroll: { to: { progress: 0.25 } } },
    { scroll: { to: { progress: 0.5 } } },
    { scroll: { to: { progress: 0.75 } } },
    { scroll: { to: { progress: 1 } } },
  ],
};

/** Tab reaches the link; the page scrolls it into view natively, since the content never moves. */
export const Keyboard = {
  render: () => <Page />,
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "link", name: sample({ en: "Read more", ko: "더 읽기" }) } },
  ],
  flow: () => [{ press: "Tab" }],
};

/** Reduced motion: `--motion-parallax` is 0, so every shape rests where it is drawn. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Page />
    </div>
  ),
};
