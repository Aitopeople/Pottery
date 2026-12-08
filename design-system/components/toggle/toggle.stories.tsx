import { Toggle } from "@/components/ui/toggle";
import { sample } from "@/lib/sample";

export default {
  title: "Actions/Toggle",
  component: Toggle,
  args: { children: sample({ en: "Bold", ko: "굵게" }), "aria-label": sample({ en: "Bold", ko: "굵게" }) },
};

export const Default = {};
export const Pressed = { args: { defaultPressed: true } };
export const Disabled = { args: { disabled: true } };
export const FocusVisible = { args: { autoFocus: true } };
