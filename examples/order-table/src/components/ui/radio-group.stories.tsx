import { Field, FieldError } from "@/components/ui/field";
import * as React from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Radio Group",
  component: RadioGroup,
};

export const Default = {
  render: () => (
    <RadioGroup defaultValue="standard" aria-label={sample({ en: "Delivery method", ko: "배송 방식" })}>
      <RadioGroupItem value="standard">{sample({ en: "Standard delivery", ko: "일반 배송" })}</RadioGroupItem>
      <RadioGroupItem value="dawn">{sample({ en: "Early-morning delivery", ko: "새벽 배송" })}</RadioGroupItem>
      <RadioGroupItem value="pickup">{sample({ en: "Store pickup", ko: "매장 픽업" })}</RadioGroupItem>
      <RadioGroupItem value="quick" disabled>
        {sample({ en: "Same-day courier (coming soon)", ko: "퀵 배송 (준비 중)" })}
      </RadioGroupItem>
    </RadioGroup>
  ),
};

export const Disabled = {
  render: () => (
    <RadioGroup defaultValue="standard" disabled aria-label={sample({ en: "Delivery method", ko: "배송 방식" })}>
      <RadioGroupItem value="standard">{sample({ en: "Standard delivery", ko: "일반 배송" })}</RadioGroupItem>
      <RadioGroupItem value="dawn">{sample({ en: "Early-morning delivery", ko: "새벽 배송" })}</RadioGroupItem>
      <RadioGroupItem value="pickup">{sample({ en: "Store pickup", ko: "매장 픽업" })}</RadioGroupItem>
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
      <RadioGroup defaultValue="standard" aria-label={sample({ en: "Delivery method", ko: "배송 방식" })}>
        <RadioGroupItem value="standard">{sample({ en: "Standard delivery", ko: "일반 배송" })}</RadioGroupItem>
        <RadioGroupItem value="dawn">{sample({ en: "Early-morning delivery", ko: "새벽 배송" })}</RadioGroupItem>
        <RadioGroupItem value="pickup">{sample({ en: "Store pickup", ko: "매장 픽업" })}</RadioGroupItem>
      </RadioGroup>
    </FocusFirst>
  ),
};

/** Inside an invalid Field each radio gets the danger border. */
export const Invalid = {
  render: () => (
    <Field invalid>
      <RadioGroup aria-label={sample({ en: "Delivery method", ko: "배송 방식" })}>
        <RadioGroupItem value="standard">{sample({ en: "Standard delivery", ko: "일반 배송" })}</RadioGroupItem>
        <RadioGroupItem value="dawn">{sample({ en: "Early-morning delivery", ko: "새벽 배송" })}</RadioGroupItem>
      </RadioGroup>
      <FieldError match>{sample({ en: "Choose a delivery method", ko: "배송 방식을 고른다" })}</FieldError>
    </Field>
  ),
};
