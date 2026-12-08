import { Combobox } from "@/components/ui/combobox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { sample } from "@/lib/sample";

const carriers = [
  { label: sample({ en: "CJ Logistics", ko: "CJ대한통운" }), value: "cj" },
  { label: sample({ en: "Hanjin Express", ko: "한진택배" }), value: "hanjin" },
  { label: sample({ en: "Lotte Global Logistics", ko: "롯데택배" }), value: "lotte" },
  { label: sample({ en: "Korea Post", ko: "우체국택배" }), value: "epost" },
  { label: sample({ en: "Logen", ko: "로젠택배" }), value: "logen" },
];

export default {
  title: "Forms/Combobox",
  component: Combobox,
  args: {
    options: carriers,
    placeholder: sample({ en: "Search carriers", ko: "택배사 검색" }),
    "aria-label": sample({ en: "Carrier", ko: "택배사" }),
    emptyText: sample({ en: "No matching carrier", ko: "찾는 항목이 없다" }),
    labels: sample({ en: undefined, ko: { open: "목록 열기" } }),
    className: "max-w-[20rem]",
  },
};

export const Default = {};
export const WithValue = { args: { defaultValue: carriers[1] } };
export const Open = { args: { defaultOpen: true, defaultValue: carriers[0] } };
export const Empty = { args: { defaultOpen: true, options: [] } };
export const FocusVisible = { args: { autoFocus: true } };
export const Disabled = { args: { disabled: true } };
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Carrier", ko: "택배사" })}</FieldLabel>
      <Combobox
        options={carriers}
        placeholder={sample({ en: "Search carriers", ko: "택배사 검색" })}
        labels={sample({ en: undefined, ko: { open: "목록 열기" } })}
      />
      <FieldError match>{sample({ en: "Choose a carrier", ko: "택배사를 고른다" })}</FieldError>
    </Field>
  ),
};
