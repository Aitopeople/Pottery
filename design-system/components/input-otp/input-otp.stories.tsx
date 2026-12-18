import { Field, FieldError } from "@/components/ui/field";
import * as React from "react";
import { InputOTP } from "@/components/ui/input-otp";
import { sample } from "@/lib/sample";

/**
 * Base UI names the first slot only from a `<label>` (or FieldLabel) and ignores `aria-label` on it,
 * so every story labels the field the way a product should.
 */
function Labelled(Story: React.ComponentType) {
  return (
    <div className="flex flex-col gap-2xs">
      <label htmlFor="otp-code" className="text-body-sm font-medium text-fg">
        {sample({ en: "Verification code", ko: "인증번호" })}
      </label>
      <Story />
    </div>
  );
}

export default {
  title: "Forms/Input OTP",
  component: InputOTP,
  argTypes: {
    length: { control: { type: "number", min: 1, max: 8 } },
  },
  args: {
    length: 6,
    id: "otp-code",
    labels: sample({ en: undefined, ko: { slot: (position: number) => `${position}번째 자리` } }),
  },
  decorators: [Labelled],
};

export const Default = {
  keyboardFlow: () => {
    const first = { role: "textbox", name: sample({ en: "Verification code", ko: "인증번호" }) };
    return [
      { press: "Tab" }, { expectFocus: first },
      { press: "1" }, { press: "2" },
      { expectFocus: { role: "textbox", name: sample({ en: "Digit 3", ko: "3번째 자리" }) } },
      { press: "Backspace" }, { expectFocus: { role: "textbox", name: sample({ en: "Digit 2", ko: "2번째 자리" }) } },
    ];
  },
  tags: ["reflow"],
};
export const FourDigits = { args: { length: 4 } };
export const Filled = { tags: ["reflow"], args: { defaultValue: "482915" } };
export const Masked = { args: { mask: true, defaultValue: "4829" } };

/** Focuses the first slot on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLElement>("input")?.focus(), []);
  return <div ref={ref}>{children}</div>;
}

export const FocusVisible = {
  render: (args: React.ComponentProps<typeof InputOTP>) => (
    <FocusFirst>
      <InputOTP {...args} />
    </FocusFirst>
  ),
};

export const Disabled = { args: { disabled: true, defaultValue: "4829" } };

/** Inside an invalid Field every slot gets the danger border. */
export const Invalid = {
  render: (args: React.ComponentProps<typeof InputOTP>) => (
    <Field invalid className="gap-2xs">
      <InputOTP {...args} defaultValue="482" />
      <FieldError match>{sample({ en: "Enter all 6 digits", ko: "6자리를 모두 입력해 주세요" })}</FieldError>
    </Field>
  ),
};
