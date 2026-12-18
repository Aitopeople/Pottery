import { Field, FieldError } from "@/components/ui/field";
import * as React from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Radio Group",
  component: RadioGroup,
};

export const Default = {
  keyboardFlow: () => {
    const system = { role: "radio", name: sample({ en: "System default", ko: "시스템 설정" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...system, checked: true } },
      { press: "ArrowRight" },
      { expectFocus: { role: "radio", name: sample({ en: "Light", ko: "라이트" }), checked: true } },
      { press: "ArrowLeft" }, { expectFocus: { ...system, checked: true } },
    ];
  },
  args: { defaultValue: "system", disabled: false },
  argTypes: { defaultValue: { options: ["system", "light", "dark"] } },
  render: (args: import("react").ComponentProps<typeof RadioGroup>) => (
    <RadioGroup {...args} aria-label={sample({ en: "Theme", ko: "테마" })}>
      <RadioGroupItem value="system">{sample({ en: "System default", ko: "시스템 설정" })}</RadioGroupItem>
      <RadioGroupItem value="light">{sample({ en: "Light", ko: "라이트" })}</RadioGroupItem>
      <RadioGroupItem value="dark">{sample({ en: "Dark", ko: "다크" })}</RadioGroupItem>
      <RadioGroupItem value="contrast" disabled>
        {sample({ en: "High contrast (coming soon)", ko: "고대비 (준비 중)" })}
      </RadioGroupItem>
    </RadioGroup>
  ),
};

export const Disabled = {
  render: () => (
    <RadioGroup defaultValue="system" disabled aria-label={sample({ en: "Theme", ko: "테마" })}>
      <RadioGroupItem value="system">{sample({ en: "System default", ko: "시스템 설정" })}</RadioGroupItem>
      <RadioGroupItem value="light">{sample({ en: "Light", ko: "라이트" })}</RadioGroupItem>
      <RadioGroupItem value="dark">{sample({ en: "Dark", ko: "다크" })}</RadioGroupItem>
    </RadioGroup>
  ),
};

/** Focuses the checked radio on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus(), []);
  return <div ref={ref}>{children}</div>;
}

export const FocusVisible = {
  render: () => (
    <FocusFirst>
      <RadioGroup defaultValue="system" aria-label={sample({ en: "Theme", ko: "테마" })}>
        <RadioGroupItem value="system">{sample({ en: "System default", ko: "시스템 설정" })}</RadioGroupItem>
        <RadioGroupItem value="light">{sample({ en: "Light", ko: "라이트" })}</RadioGroupItem>
        <RadioGroupItem value="dark">{sample({ en: "Dark", ko: "다크" })}</RadioGroupItem>
      </RadioGroup>
    </FocusFirst>
  ),
};

/** Inside an invalid Field each radio gets the danger border. */
export const Invalid = {
  render: () => (
    <Field invalid>
      <RadioGroup aria-label={sample({ en: "Theme", ko: "테마" })}>
        <RadioGroupItem value="system">{sample({ en: "System default", ko: "시스템 설정" })}</RadioGroupItem>
        <RadioGroupItem value="light">{sample({ en: "Light", ko: "라이트" })}</RadioGroupItem>
      </RadioGroup>
      <FieldError match>{sample({ en: "Choose a theme", ko: "테마를 선택해 주세요" })}</FieldError>
    </Field>
  ),
};
