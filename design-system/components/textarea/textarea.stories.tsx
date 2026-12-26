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

export const Default = {
  keyboardFlow: () => {
    const field = { role: "textbox", name: sample({ en: "Note", ko: "메모" }) };
    return [
      { press: "Tab" }, { press: "x" }, { press: "y" }, { expectFocus: { ...field, value: "xy" } },
      { press: "Backspace" }, { expectFocus: { ...field, value: "x" } },
    ];
  },
};
export const LongHint = {
  tags: ["reflow", "narrow", "short"],
  args: { autoGrow: true, rows: 2, placeholder: sample({
    en: "Example: Please leave the package near the blue door by the side entrance.",
    ko: "예를 들어 건물 옆 출입구에 있는 파란색 문 앞에 상자를 놓아 주세요.",
  }) },
};
export const AutoGrow = {
  tags: ["reflow", "narrow"],
  args: { autoGrow: true, defaultValue: sample({
    en: "First line\nSecond line\nThird line\nThis last line stays visible even after a long paste.",
    ko: "첫 줄\n둘째 줄\n셋째 줄\n긴 내용을 붙여넣어도 마지막 줄을 볼 수 있어요.",
  }) },
};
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
