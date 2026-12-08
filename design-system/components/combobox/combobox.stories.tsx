import { Combobox } from "@/components/ui/combobox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";

const carriers = [
  { label: "CJ대한통운", value: "cj" },
  { label: "한진택배", value: "hanjin" },
  { label: "롯데택배", value: "lotte" },
  { label: "우체국택배", value: "epost" },
  { label: "로젠택배", value: "logen" },
];

export default {
  title: "Forms/Combobox",
  component: Combobox,
  args: { options: carriers, placeholder: "택배사 검색", "aria-label": "택배사", className: "max-w-[20rem]" },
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
      <FieldLabel>택배사</FieldLabel>
      <Combobox options={carriers} placeholder="택배사 검색" />
      <FieldError match>택배사를 고른다</FieldError>
    </Field>
  ),
};
