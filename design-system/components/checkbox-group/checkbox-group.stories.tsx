import * as React from "react";
import { CheckboxGroup, CheckboxGroupItem } from "@/components/ui/checkbox-group";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Checkbox Group",
  component: CheckboxGroup,
};

export const Default = {
  render: () => (
    <CheckboxGroup name="status" defaultValue={["paid"]} aria-label={sample({ en: "Statuses to show", ko: "표시할 상태" })}>
      <CheckboxGroupItem value="paid">{sample({ en: "Paid", ko: "결제 완료" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="shipping">{sample({ en: "Shipping", ko: "배송 중" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="canceled">{sample({ en: "Canceled", ko: "취소" })}</CheckboxGroupItem>
    </CheckboxGroup>
  ),
};

export const Disabled = {
  render: () => (
    <CheckboxGroup defaultValue={["paid"]} disabled aria-label={sample({ en: "Statuses to show", ko: "표시할 상태" })}>
      <CheckboxGroupItem value="paid">{sample({ en: "Paid", ko: "결제 완료" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="shipping">{sample({ en: "Shipping", ko: "배송 중" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="canceled">{sample({ en: "Canceled", ko: "취소" })}</CheckboxGroupItem>
    </CheckboxGroup>
  ),
};

/** Focuses the first checkbox on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLElement>('[role="checkbox"]')?.focus(), []);
  return <div ref={ref}>{children}</div>;
}

export const FocusVisible = {
  render: () => (
    <FocusFirst>
      <CheckboxGroup defaultValue={["paid"]} aria-label={sample({ en: "Statuses to show", ko: "표시할 상태" })}>
        <CheckboxGroupItem value="paid">{sample({ en: "Paid", ko: "결제 완료" })}</CheckboxGroupItem>
        <CheckboxGroupItem value="shipping">{sample({ en: "Shipping", ko: "배송 중" })}</CheckboxGroupItem>
        <CheckboxGroupItem value="canceled">{sample({ en: "Canceled", ko: "취소" })}</CheckboxGroupItem>
      </CheckboxGroup>
    </FocusFirst>
  ),
};
