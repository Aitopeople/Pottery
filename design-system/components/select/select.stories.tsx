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
