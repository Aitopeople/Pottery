import * as React from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default {
  title: "Forms/Radio Group",
  component: RadioGroup,
};

export const Default = {
  render: () => (
    <RadioGroup defaultValue="standard" aria-label="배송 방식">
      <RadioGroupItem value="standard">일반 배송</RadioGroupItem>
      <RadioGroupItem value="dawn">새벽 배송</RadioGroupItem>
      <RadioGroupItem value="pickup">매장 픽업</RadioGroupItem>
      <RadioGroupItem value="quick" disabled>
        퀵 배송 (준비 중)
      </RadioGroupItem>
    </RadioGroup>
  ),
};

export const Disabled = {
  render: () => (
    <RadioGroup defaultValue="standard" disabled aria-label="배송 방식">
      <RadioGroupItem value="standard">일반 배송</RadioGroupItem>
      <RadioGroupItem value="dawn">새벽 배송</RadioGroupItem>
      <RadioGroupItem value="pickup">매장 픽업</RadioGroupItem>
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
      <RadioGroup defaultValue="standard" aria-label="배송 방식">
        <RadioGroupItem value="standard">일반 배송</RadioGroupItem>
        <RadioGroupItem value="dawn">새벽 배송</RadioGroupItem>
        <RadioGroupItem value="pickup">매장 픽업</RadioGroupItem>
      </RadioGroup>
    </FocusFirst>
  ),
};
