import { Switch } from "@/components/ui/switch";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Switch",
  component: Switch,
  args: { "aria-label": sample({ en: "Auto-print shipping labels", ko: "자동 송장 출력" }) },
};

export const Off = {};
export const On = { args: { defaultChecked: true } };
export const Disabled = { args: { disabled: true } };
