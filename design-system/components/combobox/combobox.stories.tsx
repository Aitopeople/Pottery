import { Combobox } from "@/components/ui/combobox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { sample } from "@/lib/sample";

const teams = [
  { label: sample({ en: "Design", ko: "디자인" }), value: "design" },
  { label: sample({ en: "Engineering", ko: "개발" }), value: "engineering" },
  { label: sample({ en: "Marketing", ko: "마케팅" }), value: "marketing" },
  { label: sample({ en: "Research", ko: "리서치" }), value: "research" },
  { label: sample({ en: "Operations", ko: "운영" }), value: "operations" },
];

export default {
  title: "Forms/Combobox",
  component: Combobox,
  args: {
    options: teams,
    placeholder: sample({ en: "Search teams", ko: "팀 검색" }),
    "aria-label": sample({ en: "Team", ko: "팀" }),
    emptyText: sample({ en: "No matching team", ko: "일치하는 팀이 없어요" }),
    labels: sample({ en: undefined, ko: { open: "목록 열기" } }),
    className: "max-w-[20rem]",
  },
};

export const Default = {
  keyboardFlow: () => {
    const input = { role: "combobox", name: sample({ en: "Team", ko: "팀" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...input, expanded: false } },
      { press: "ArrowDown" }, { expectFocus: { ...input, expanded: true } },
      { press: "Escape" }, { expectFocus: { ...input, expanded: false } },
    ];
  },
};
export const WithValue = { args: { defaultValue: teams[1] } };
export const Open = {
  tags: ["narrow", "short", "reflow"],
  args: { defaultOpen: true, defaultValue: teams[0] },
};
export const Empty = { args: { defaultOpen: true, options: [] } };
export const FocusVisible = { args: { autoFocus: true } };
export const Disabled = { args: { disabled: true } };
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Team", ko: "팀" })}</FieldLabel>
      <Combobox
        options={teams}
        placeholder={sample({ en: "Search teams", ko: "팀 검색" })}
        labels={sample({ en: undefined, ko: { open: "목록 열기" } })}
      />
      <FieldError match>{sample({ en: "Choose a team", ko: "팀을 선택해 주세요" })}</FieldError>
    </Field>
  ),
};

const multipleLabels = sample({
  en: undefined,
  ko: {
    open: "목록 열기",
    selected: "고른 항목",
    remove: (label: string) => `${label} 빼기`,
    chipHint: "Backspace나 Delete를 누르면 빠져요",
    selectedCount: (count: number) => `${count}개를 골랐어요. 입력 맨 앞에서 왼쪽 화살표를 누르면 고른 항목으로 가요`,
  },
});

/** `multiple`: each pick is a chip in the input, and the list stays open after it. */
export const Multiple = {
  args: { multiple: true, labels: multipleLabels, placeholder: sample({ en: "Filter by team", ko: "팀별 필터" }), "aria-label": sample({ en: "Teams", ko: "팀" }) },
};
/** Chips wrap onto a second line when they don't fit. */
export const MultipleWithValue = {
  tags: ["reflow"],
  args: { ...Multiple.args, defaultValue: ["design", "engineering", "marketing", "research"] },
};
