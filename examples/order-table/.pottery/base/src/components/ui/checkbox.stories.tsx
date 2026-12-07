import { Checkbox } from "@/components/ui/checkbox";

export default {
  title: "Components/Checkbox",
  component: Checkbox,
  args: { "aria-label": "선택" },
};

export const Unchecked = {};
export const Checked = { args: { defaultChecked: true } };
export const Indeterminate = { args: { indeterminate: true } };
export const Disabled = { args: { disabled: true, defaultChecked: true } };
export const WithLabel = {
  render: () => (
    <label className="flex items-center gap-xs text-body-sm text-fg">
      <Checkbox /> 약관에 동의합니다
    </label>
  ),
};
