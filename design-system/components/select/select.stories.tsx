import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { sample } from "@/lib/sample";

const statuses = [
  { label: sample({ en: "To do", ko: "할 일" }), value: "todo" },
  { label: sample({ en: "In progress", ko: "진행 중" }), value: "active" },
  { label: sample({ en: "Done", ko: "완료" }), value: "done" },
  { label: sample({ en: "On hold", ko: "보류" }), value: "hold" },
];

export default {
  title: "Forms/Select",
  component: Select,
  argTypes: { size: { options: ["sm", "md", "lg"] } },
  args: {
    size: "md", disabled: false,
    options: statuses,
    placeholder: sample({ en: "Task status", ko: "작업 상태" }),
    "aria-label": sample({ en: "Task status", ko: "작업 상태" }),
  },
};

export const Default = {};
export const WithValue = {
  args: { defaultValue: "active" },
  keyboardFlow: () => {
    const field = { role: "combobox", name: sample({ en: "Task status", ko: "작업 상태" }) };
    return [
      { press: "Tab" }, { expectFocus: field }, { press: "Enter" },
      { waitFor: { role: "option", name: sample({ en: "In progress", ko: "진행 중" }) } },
      { press: "ArrowDown" }, { press: "Enter" },
      { expectFocus: { ...field, text: sample({ en: "Done", ko: "완료" }) } },
    ];
  },
};
export const Disabled = { args: { disabled: true } };
export const Open = {
  tags: ["narrow", "short", "reflow"],
  args: {
    defaultOpen: true,
    defaultValue: "todo",
    options: [...statuses, { label: sample({ en: "Archived", ko: "보관됨" }), value: "archived", disabled: true }],
  },
};
export const FocusVisible = { args: { autoFocus: true } };

/** Inside an invalid Field the trigger gets the danger border. */
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Task status", ko: "작업 상태" })}</FieldLabel>
      <Select options={statuses} placeholder={sample({ en: "Task status", ko: "작업 상태" })} aria-label={sample({ en: "Task status", ko: "작업 상태" })} />
      <FieldError match>{sample({ en: "Choose a task status", ko: "작업 상태를 선택해 주세요" })}</FieldError>
    </Field>
  ),
};

export const Described = {
  tags: ["reflow", "narrow"],
  render: () => (
    <div className="flex max-w-[22rem] flex-col gap-xs">
      <label id="status-label" htmlFor="status-choice">{sample({ en: "Status", ko: "작업 상태" })}</label>
      <Select id="status-choice" aria-labelledby="status-label" aria-describedby="status-help"
        defaultValue="todo" options={statuses.map((option, i) => i ? option : {
          ...option, description: sample({ en: "Ready to begin when assigned", ko: "담당자를 정하면 시작할 수 있어요" }),
        })} />
      <p id="status-help">{sample({ en: "Choose the current step", ko: "현재 단계를 골라 주세요" })}</p>
    </div>
  ),
};

export const CustomMarks = {
  args: {
    defaultValue: "active", triggerIcon: "↕", itemIndicator: "●", unstyled: true,
    classNames: {
      trigger: "inline-flex min-h-control-lg max-w-full items-center gap-md border-b-2 px-sm font-mono focus-visible:outline-2 focus-visible:outline-offset-2",
      popup: "max-h-(--available-height) max-w-(--available-width) overflow-auto border bg-surface p-2xs text-fg",
      item: "flex min-h-control-md items-center gap-sm px-sm data-highlighted:bg-surface-muted data-highlighted:underline",
    },
  },
};
