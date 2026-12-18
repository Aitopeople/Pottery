import { Autocomplete } from "@/components/ui/autocomplete";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Autocomplete",
  component: Autocomplete,
  args: {
    items: sample({
      en: ["Seoul", "Busan", "Daegu", "Incheon", "Gwangju", "Daejeon", "Ulsan"],
      ko: ["서울특별시", "부산광역시", "대구광역시", "인천광역시", "광주광역시", "대전광역시", "울산광역시"],
    }),
    placeholder: sample({ en: "City", ko: "도시" }),
    "aria-label": sample({ en: "City", ko: "도시" }),
    emptyText: sample({ en: "No suggestions", ko: "추천 도시가 없어요" }),
    className: "max-w-[20rem]",
  },
};

export const Default = {
  keyboardFlow: () => {
    const city = { role: "combobox", name: sample({ en: "City", ko: "도시" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...city, expanded: false } },
      { press: "ArrowDown" }, { expectFocus: { ...city, expanded: true } },
      { press: "ArrowDown" }, { press: "Enter" },
      { expectFocus: { ...city, expanded: false, value: sample({ en: "Seoul", ko: "서울특별시" }) } },
    ];
  },
};
export const Open = {
  tags: ["narrow", "short", "reflow"],
  args: { defaultOpen: true },
};
export const Empty = { args: { defaultOpen: true, items: [] } };
export const FocusVisible = { args: { autoFocus: true } };
export const Disabled = { args: { disabled: true } };
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "City", ko: "도시" })}</FieldLabel>
      <Autocomplete
        items={sample({ en: ["Seoul", "Busan", "Daegu"], ko: ["서울특별시", "부산광역시", "대구광역시"] })}
        placeholder={sample({ en: "City", ko: "도시" })}
      />
      <FieldError match>{sample({ en: "Enter a city", ko: "도시를 입력해 주세요" })}</FieldError>
    </Field>
  ),
};

/** Text already in the input; `value`/`onValueChange` control it the same way. */
export const WithValue = { args: { defaultValue: sample({ en: "Busan", ko: "부산광역시" }) } };
