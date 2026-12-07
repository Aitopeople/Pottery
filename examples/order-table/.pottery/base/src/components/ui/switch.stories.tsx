import { Switch } from "@/components/ui/switch";

export default {
  title: "Forms/Switch",
  component: Switch,
  args: { "aria-label": "자동 송장 출력" },
};

export const Off = {};
export const On = { args: { defaultChecked: true } };
export const Disabled = { args: { disabled: true } };
