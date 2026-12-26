import { Toggle } from "@/components/ui/toggle";
import { sample } from "@/lib/sample";

export default {
  title: "Actions/Toggle",
  component: Toggle,
  args: { children: sample({ en: "Bold", ko: "굵게" }), "aria-label": sample({ en: "Bold", ko: "굵게" }) },
};

export const Default = {
  keyboardFlow: () => {
    const bold = { role: "button", name: sample({ en: "Bold", ko: "굵게" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...bold, pressed: false } },
      { press: "Space" }, { expectFocus: { ...bold, pressed: true } },
      { press: "Space" }, { expectFocus: { ...bold, pressed: false } },
    ];
  },
};
export const IconOnly = {
  render: () => (
    <Toggle iconOnly aria-label={sample({ en: "Bookmark", ko: "북마크" })}>
      <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M4 2h10v14l-5-3-5 3Z" />
      </svg>
    </Toggle>
  ),
};
export const Pressed = { args: { defaultPressed: true } };
export const Disabled = { args: { disabled: true } };
export const FocusVisible = { args: { autoFocus: true } };
