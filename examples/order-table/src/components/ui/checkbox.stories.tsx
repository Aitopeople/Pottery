import { Checkbox } from "@/components/ui/checkbox";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Checkbox",
  component: Checkbox,
  args: { "aria-label": sample({ en: "Select", ko: "선택" }) },
};

export const Unchecked = {};
export const Checked = { args: { defaultChecked: true } };
export const Indeterminate = { args: { indeterminate: true } };
export const Disabled = { args: { disabled: true, defaultChecked: true } };
export const WithLabel = {
  render: () => (
    <label className="flex items-center gap-xs text-body-sm text-fg">
      <Checkbox /> {sample({ en: "I agree to the terms", ko: "약관에 동의합니다" })}
    </label>
  ),
};
