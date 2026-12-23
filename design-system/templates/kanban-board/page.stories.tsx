import { useRef, useState } from "react";
import { createFormat } from "@/lib/format";
import { contentIn, listLabel, searchLabel, selectedLabel } from "./content";
import { KanbanBoard } from "./page";
import { moveLabel, retryLabel, selectLabel } from "./parts/TaskCard";

const f = createFormat();
const content = contentIn(f);

export default { title: "Templates/Kanban board", component: KanbanBoard, args: { content } };

const [first, ...rest] = content.tasks;
const destination = content.stages.find(stage => stage.id !== first?.stage);
const retry = () => ({ click: { role: "button", name: retryLabel(f) } });
const openMenu = () => [{ click: { role: "button", name: moveLabel(f, first.id) } }];
const move = () => [...openMenu(), { click: { role: "menuitem", name: destination!.label } }];

function LoadExample() {
  const [error, setError] = useState(true);
  return <KanbanBoard status={error ? "error" : "ready"} onRetry={() => setError(false)} />;
}

function MoveExample() {
  const once = useRef(true);
  return <KanbanBoard onMove={async () => {
    if (once.current) {
      once.current = false;
      throw new Error();
    }
  }} />;
}

export const Default = {};
export const Loading = { args: { status: "loading" } };
export const EmptyFirstUse = { args: { content: { ...content, tasks: [] } } };
export const ErrorRetry = { render: () => <LoadExample /> };
export const Recovered = { ...ErrorRetry, flow: () => [retry()] };
export const NoResults = first ? {
  flow: () => [{ fill: { label: searchLabel(f), value: f.text({ en: "Unassigned", ko: "미배정" }) } }],
} : {};
export const FilteredList = first ? {
  tags: ["reflow"],
  flow: () => [
    { click: { role: "checkbox", name: selectLabel(f, first.id) } },
    { click: { role: "button", name: selectedLabel(f) } },
    { click: { role: "button", name: listLabel(f) } },
  ],
} : {};
export const MoveMenu = first && destination ? { tags: ["reflow"], flow: openMenu } : {};
export const Moved = first && destination ? { flow: move } : {};
export const Moving = first && destination ? {
  render: () => <KanbanBoard onMove={() => new Promise<void>(() => {})} />,
  flow: move,
} : {};
export const MoveFailed = first && destination ? { render: () => <MoveExample />, flow: move } : {};
export const MoveRetried = first && destination ? {
  ...MoveFailed,
  flow: () => [...move(), retry()],
  keyboardFlow: () => {
    const trigger = { role: "button", name: moveLabel(f, first.id) };
    return [
      { press: "Tab" }, { press: "Tab" }, { expectFocus: { role: "searchbox", name: searchLabel(f) } },
      { press: "Tab" }, { expectFocus: { role: "button", name: selectedLabel(f) } },
      { press: "Tab" }, { expectFocus: { role: "checkbox", name: selectLabel(f, first.id) } },
      { press: "Tab" }, { expectFocus: trigger },
      { press: "Shift+ArrowRight" }, { waitFor: retry().click }, { expectFocus: trigger },
      { press: "Tab" }, { expectFocus: retry().click }, { press: "Enter" }, { expectFocus: trigger },
    ];
  },
} : {};
export const ReadOnly = first ? {
  args: { content: { ...content, tasks: [{ ...first, readOnly: true }, ...rest] } },
} : {};
export const LongText = first ? {
  tags: ["reflow"],
  args: { content: { ...content, tasks: [{ ...first, title: f.text({
    en: "Confirm delivery dates for every item in the international traveling exhibition",
    ko: "국제순회전시참여작품별배송예정일과도착후보관장소확인하기",
  }) }, ...rest] } },
} : {};
