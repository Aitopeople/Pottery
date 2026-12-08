import { Autocomplete } from "@/components/ui/autocomplete";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";

export default {
  title: "Forms/Autocomplete",
  component: Autocomplete,
  args: { items: ["서울특별시", "부산광역시", "대구광역시", "인천광역시", "광주광역시", "대전광역시", "울산광역시"], placeholder: "도시", "aria-label": "도시", className: "max-w-[20rem]" },
};

export const Default = {};
export const Open = { args: { defaultOpen: true } };
export const Empty = { args: { defaultOpen: true, items: [] } };
export const FocusVisible = { args: { autoFocus: true } };
export const Disabled = { args: { disabled: true } };
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>도시</FieldLabel>
      <Autocomplete items={["서울특별시", "부산광역시", "대구광역시"]} placeholder="도시" />
      <FieldError match>도시를 입력한다</FieldError>
    </Field>
  ),
};
