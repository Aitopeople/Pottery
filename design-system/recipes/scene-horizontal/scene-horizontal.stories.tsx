import { sample } from "@/lib/sample";
import { HorizontalItem, SceneHorizontal } from "./scene-horizontal";

export default {
  title: "Recipes/Scene: horizontal",
  tags: ["immersive"],
};

const linkName = (title: string) => sample({ en: `See the makers · ${title}`, ko: `만든 사람 보기 · ${title}` });

const items = () => [
  { id: "ceramics", title: sample({ en: "Ceramics", ko: "도자기" }), body: sample({ en: "Hand-thrown bowls and cups.", ko: "손으로 빚은 그릇과 잔." }) },
  { id: "textiles", title: sample({ en: "Textiles", ko: "직물" }), body: sample({ en: "Linen woven on old looms.", ko: "오래된 베틀로 짠 리넨." }) },
  { id: "glass", title: sample({ en: "Glass", ko: "유리" }), body: sample({ en: "Blown, cut and polished.", ko: "불고, 자르고, 다듬은 유리." }) },
  { id: "wood", title: sample({ en: "Wood", ko: "목공" }), body: sample({ en: "Stools from fallen oak.", ko: "쓰러진 참나무로 만든 의자." }) },
  { id: "paper", title: sample({ en: "Paper", ko: "종이" }), body: sample({ en: "Pressed from cotton rag.", ko: "면 조각을 눌러 만든 종이." }) },
];

const Scene = () => (
  <div className="bg-surface-muted">
    <SceneHorizontal id="crafts" title={<h2 className="text-display-md text-fg">{sample({ en: "Five crafts", ko: "다섯 가지 공예" })}</h2>}>
      {items().map((it) => (
        <HorizontalItem key={it.id}>
          <h3 className="text-heading-md text-fg">{it.title}</h3>
          <p className="text-body-md text-fg-subtle">{it.body}</p>
          <a tabIndex={0} aria-label={linkName(it.title)} href={`#${it.id}`} className="text-body-md text-primary underline">
            {sample({ en: "See the makers", ko: "만든 사람 보기" })}
          </a>
        </HorizontalItem>
      ))}
    </SceneHorizontal>
  </div>
);

export const Default = { render: () => <Scene /> };

/** Scrolled through: the track passes from right to left as the page scrolls down. */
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

/** Tab along the track: each focused item is scrolled to the stage's center. */
export const Keyboard = {
  render: () => <Scene />,
  keyboardFlow: () => items().flatMap(item => [
    { press: "Tab" }, { expectFocus: { role: "link", name: linkName(item.title) } },
  ]),
  flow: () => [{ press: "Tab" }, { press: "Tab" }, { press: "Tab" }, { press: "Tab" }, { press: "Tab" }],
};

/** Reduced motion: the items wrap into rows; nothing moves sideways. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Scene />
    </div>
  ),
};
