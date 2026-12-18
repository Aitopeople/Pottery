import { Field, FieldError } from "@/components/ui/field";
import * as React from "react";
import { Switch } from "@/components/ui/switch";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Switch",
  component: Switch,
  argTypes: { size: { options: ["sm", "md", "lg"] } },
  args: { size: "md", defaultChecked: false, disabled: false, "aria-label": sample({ en: "Email notifications", ko: "이메일 알림" }) },
};

export const Off = {
  keyboardFlow: () => {
    const control = { role: "switch", name: sample({ en: "Email notifications", ko: "이메일 알림" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...control, checked: false } },
      { press: "Space" }, { expectFocus: { ...control, checked: true } },
      { press: "Space" }, { expectFocus: { ...control, checked: false } },
    ];
  },
};
export const On = { args: { defaultChecked: true } };
export const Disabled = { args: { disabled: true } };

/** Focuses the switch on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLElement>('[role="switch"]')?.focus(), []);
  return <div ref={ref}>{children}</div>;
}

export const FocusVisible = {
  render: (args: React.ComponentProps<typeof Switch>) => (
    <FocusFirst>
      <Switch {...args} />
    </FocusFirst>
  ),
};

/** Inside an invalid Field the track gets a danger ring. */
export const Invalid = {
  render: (args: React.ComponentProps<typeof Switch>) => (
    <Field invalid>
      <Switch {...args} />
      <FieldError match>{sample({ en: "Turn on email notifications for event reminders", ko: "일정 안내를 받으려면 이메일 알림을 켜 주세요" })}</FieldError>
    </Field>
  ),
};
