import { Textarea } from "@/components/ui/textarea";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Textarea",
  component: Textarea,
  argTypes: {
    rows: { control: { type: "number", min: 1, max: 20 } },
  },
  args: { readOnly: false, placeholder: sample({ en: "Write a note", ko: "메모를 입력하세요" }), "aria-label": sample({ en: "Note", ko: "메모" }), rows: 3 },
};

export const Default = {};
export const ReadOnly = { args: { readOnly: true, defaultValue: sample({ en: "This note is available to everyone.", ko: "모두가 볼 수 있는 메모입니다." }) } };
export const Disabled = { args: { disabled: true } };
export const Invalid = {
  render: () => (
    <div className="flex max-w-[20rem] flex-col gap-2xs">
      <Textarea aria-label={sample({ en: "Note", ko: "메모" })} aria-invalid aria-describedby="note-error" rows={3} />
      <p id="note-error" className="text-label-sm text-danger-fg">
        {sample({ en: "Enter a note", ko: "메모를 입력해 주세요." })}
      </p>
    </div>
  ),
};
export const FocusVisible = { args: { autoFocus: true } };
