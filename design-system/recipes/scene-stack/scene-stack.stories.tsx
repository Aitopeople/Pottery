import { sample } from "@/lib/sample";
import { SceneStack, StackCard } from "./scene-stack";

export default {
  title: "Recipes/Scene: stack",
  tags: ["immersive"],
};

const linkName = (title: string) => sample({ en: `Learn more · ${title}`, ko: `더 알아보기 · ${title}` });

const cards = () => [
  { id: "draft", title: sample({ en: "Draft together", ko: "함께 초안 쓰기" }), body: sample({ en: "Everyone edits the same page, live.", ko: "모두가 같은 페이지를 실시간으로 고친다." }) },
  { id: "review", title: sample({ en: "Review in place", ko: "제자리에서 검토" }), body: sample({ en: "Comments sit next to the line they are about.", ko: "댓글이 해당 줄 옆에 붙는다." }) },
  { id: "publish", title: sample({ en: "Publish when ready", ko: "준비되면 게시" }), body: sample({ en: "One click, and the page is live for readers.", ko: "한 번 누르면 독자에게 공개된다." }) },
];

const Stack = () => (
  <div className="bg-surface-muted">
    <SceneStack id="features">
      {cards().map((c) => (
        <StackCard key={c.id}>
          <h3 className="text-heading-lg text-fg">{c.title}</h3>
          <p className="text-body-lg text-fg-subtle">{c.body}</p>
          <a tabIndex={0} aria-label={linkName(c.title)} href={`#${c.id}`} className="text-body-md text-primary underline">
            {sample({ en: "Learn more", ko: "더 알아보기" })}
          </a>
        </StackCard>
      ))}
    </SceneStack>
  </div>
);

export const Default = { render: () => <Stack /> };

/** Scrolled through: each card slides over the last, which scales down and darkens behind it. */
export const Scrolled = {
  render: () => <Stack />,
  flow: () => [
    { scroll: { to: { progress: 0 } } },
    { scroll: { to: { progress: 0.25 } } },
    { scroll: { to: { progress: 0.5 } } },
    { scroll: { to: { progress: 0.75 } } },
    { scroll: { to: { progress: 1 } } },
  ],
};

/** Tab through the cards' links: each focused card is brought to the top of the stack. */
export const Keyboard = {
  render: () => <Stack />,
  keyboardFlow: () => cards().flatMap(item => [
    { press: "Tab" }, { expectFocus: { role: "link", name: linkName(item.title) } },
  ]),
  flow: () => [{ press: "Tab" }, { press: "Tab" }, { press: "Tab" }],
};

/** Reduced motion: the cards as a plain list, none scaled or darkened. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stack />
    </div>
  ),
};
