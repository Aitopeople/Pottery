import { TagsInput } from "@/components/ui/tags-input";
import { sample } from "@/lib/sample";

export default { title: "Forms/Tags input", component: TagsInput };

const label = () => sample({ en: "Topics", ko: "주제" });
const initial = () => sample({ en: ["Drawing", "Music"], ko: ["그림", "음악"] });
const remove = (value: string) => sample({ en: "Remove " + value, ko: value + " 삭제" });
const labels = () => ({
  ...sample({
    en: { add: "Add", hint: "Press Enter to add. Separate pasted entries with commas or line breaks.", duplicate: "Already added." },
    ko: { add: "추가", hint: "Enter로 추가하세요. 여러 항목은 쉼표나 줄 바꿈으로 구분해 붙여넣으세요.", duplicate: "이미 추가한 항목이에요." },
  }),
  remove,
  limit: (n: number) => sample({ en: "Limit of " + n + " reached. Remaining entries are still in the input.", ko: n + "개까지 추가할 수 있어요. 나머지는 입력 칸에 남겨 뒀어요." }),
  count: (n: number) => sample({ en: n + " added", ko: n + "개 추가됨" }),
});

export const Default = {
  args: { label: label(), max: 5, disabled: false },
  tags: ["narrow", "reflow", "density-aware"],
  render: (args: { label: string; max: number; disabled: boolean }) => (
    <TagsInput {...args} defaultValue={initial()} labels={labels()} />
  ),
};

export const AtLimit = {
  tags: ["narrow", "reflow"],
  render: () => <TagsInput label={label()} max={2} defaultValue={initial()} labels={labels()} />,
  flow: () => [
    { fill: { role: "textbox", label: label(), value: sample({ en: "Climbing", ko: "등산" }) } }, { press: "Enter" },
    { expectFocus: { role: "textbox", name: label(), value: sample({ en: "Climbing", ko: "등산" }) } },
  ],
};

export const RemoveLast = {
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "button", name: remove(initial()[0]!) } },
    { press: "Tab" }, { press: "Tab" }, { expectFocus: { role: "textbox", name: label() } },
    { press: "Backspace" }, { expectFocus: { role: "button", name: remove(initial()[1]!) } },
    { press: "Delete" }, { expectFocus: { role: "button", name: remove(initial()[0]!) } },
    { press: "Delete" }, { expectFocus: { role: "textbox", name: label() } },
  ],
  render: () => <TagsInput label={label()} defaultValue={initial()} labels={labels()} />,
  flow: () => [
    { click: { role: "textbox", name: label() } }, { press: "Backspace" },
    { expectFocus: { role: "button", name: remove(initial()[1]!) } }, { press: "Delete" },
    { expectFocus: { role: "button", name: remove(initial()[0]!) } },
  ],
};
