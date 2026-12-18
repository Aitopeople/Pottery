import * as React from "react";
import { CheckboxGroup, CheckboxGroupItem } from "@/components/ui/checkbox-group";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Checkbox Group",
  component: CheckboxGroup,
};

export const Default = {
  keyboardFlow: () => {
    const task = { role: "checkbox", name: sample({ en: "To do", ko: "할 일" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...task, checked: true } },
      { press: "Space" }, { expectFocus: { ...task, checked: false } },
      { press: "Tab" }, { press: "Space" },
      { expectFocus: { role: "checkbox", name: sample({ en: "In progress", ko: "진행 중" }), checked: true } },
    ];
  },
  render: () => (
    <CheckboxGroup name="status" defaultValue={["todo"]} aria-label={sample({ en: "Statuses to show", ko: "표시할 상태" })}>
      <CheckboxGroupItem value="todo">{sample({ en: "To do", ko: "할 일" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="in-progress">{sample({ en: "In progress", ko: "진행 중" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="done">{sample({ en: "Done", ko: "완료" })}</CheckboxGroupItem>
    </CheckboxGroup>
  ),
};

export const Disabled = {
  render: () => (
    <CheckboxGroup defaultValue={["todo"]} disabled aria-label={sample({ en: "Statuses to show", ko: "표시할 상태" })}>
      <CheckboxGroupItem value="todo">{sample({ en: "To do", ko: "할 일" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="in-progress">{sample({ en: "In progress", ko: "진행 중" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="done">{sample({ en: "Done", ko: "완료" })}</CheckboxGroupItem>
    </CheckboxGroup>
  ),
};

/** Focuses the first checkbox on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLElement>('[role="checkbox"]')?.focus(), []);
  return <div ref={ref}>{children}</div>;
}

export const FocusVisible = {
  render: () => (
    <FocusFirst>
      <CheckboxGroup defaultValue={["todo"]} aria-label={sample({ en: "Statuses to show", ko: "표시할 상태" })}>
        <CheckboxGroupItem value="todo">{sample({ en: "To do", ko: "할 일" })}</CheckboxGroupItem>
        <CheckboxGroupItem value="in-progress">{sample({ en: "In progress", ko: "진행 중" })}</CheckboxGroupItem>
        <CheckboxGroupItem value="done">{sample({ en: "Done", ko: "완료" })}</CheckboxGroupItem>
      </CheckboxGroup>
    </FocusFirst>
  ),
};
