import { Toggle } from "@/components/ui/toggle";

export default {
  title: "Actions/Toggle",
  component: Toggle,
  args: { children: "굵게", "aria-label": "굵게" },
};

export const Default = {};
export const Pressed = { args: { defaultPressed: true } };
export const Disabled = { args: { disabled: true } };
export const FocusVisible = { args: { autoFocus: true } };
