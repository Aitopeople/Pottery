import { Editable } from "@/components/ui/editable";
import { sample } from "@/lib/sample";

export default { title: "Forms/Editable", component: Editable };

const label = () => sample({ en: "Display name", ko: "표시 이름" });
const labels = () => sample({
  en: {
    edit: "Edit", save: "Save", cancel: "Cancel", saving: "Saving…", empty: "No value",
    failed: "Couldn’t save. Your draft is here. Try again.",
    conflict: "The value changed elsewhere. Copy your draft or cancel to see the latest value.",
  },
  ko: {
    edit: "수정", save: "저장", cancel: "취소", saving: "저장 중…", empty: "값 없음",
    failed: "저장하지 못했어요. 작성한 내용은 남아 있어요. 다시 시도해 주세요.",
    conflict: "다른 곳에서 값이 바뀌었어요. 작성한 내용을 복사하거나 취소해서 새 값을 확인하세요.",
  },
});
const initial = () => sample({ en: "Min Lee", ko: "이민" });
const edit = () => ({ role: "button", name: labels().edit + " " + label() });
const change = () => [
  { click: edit() },
  { fill: { role: "textbox", label: label(), value: sample({ en: "Min Lee Kim", ko: "이민 김" }) } },
  { press: "Enter" },
];

export const Default = {
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: edit() }, { press: "Enter" },
    { expectFocus: { role: "textbox", name: label() } },
    { press: "x" }, { press: "Escape" }, { expectFocus: edit() },
    { press: "Enter" }, { expectFocus: { role: "textbox", name: label(), value: initial() } },
    { press: "Escape" }, { expectFocus: edit() },
  ],
  args: { label: label(), defaultValue: initial(), disabled: false },
  tags: ["narrow", "reflow", "density-aware"],
  render: (args: { label: string; defaultValue: string; disabled: boolean }) => (
    <Editable {...args} labels={labels()} />
  ),
};

export const Saved = {
  render: () => <Editable label={label()} defaultValue={initial()} labels={labels()} />,
  flow: () => [...change(), { expectFocus: edit() }],
};

export const Pending = {
  render: () => <Editable label={label()} labels={labels()} onSave={() => new Promise<void>(() => undefined)} />,
  flow: () => [...change(), { waitFor: { role: "button", name: labels().saving } }],
};

export const Failed = {
  keyboardFlow: () => [
    { press: "Tab" }, { press: "Enter" }, { expectFocus: { role: "textbox", name: label() } },
    { press: "y" }, { press: "Enter" }, { waitFor: { role: "alert", name: "" } },
    { expectFocus: { role: "textbox", name: label(), value: "y" } },
    { press: "Escape" }, { expectFocus: edit() },
    { press: "Enter" }, { press: "y" }, { press: "Tab" }, { press: "Tab" },
    { expectFocus: { role: "button", name: labels().save } },
    { press: "Enter" }, { waitFor: { role: "alert", name: "" } },
    { expectFocus: { role: "button", name: labels().save } },
  ],
  tags: ["narrow", "reflow", "short"],
  render: () => <Editable label={label()} defaultValue={initial()} labels={labels()} onSave={() => Promise.reject(new Error("Offline"))} />,
  flow: () => [...change(), { waitFor: { role: "alert", name: "" } }],
};

export const Disabled = {
  render: () => <Editable label={label()} defaultValue={initial()} disabled labels={labels()} />,
};
