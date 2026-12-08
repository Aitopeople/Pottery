import { CheckboxGroup, CheckboxGroupItem } from "@/components/ui/checkbox-group";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Checkbox Group",
  component: CheckboxGroup,
};

export const Default = {
  render: () => (
    <CheckboxGroup defaultValue={["paid"]} aria-label={sample({ en: "Statuses to show", ko: "표시할 상태" })}>
      <CheckboxGroupItem value="paid">{sample({ en: "Paid", ko: "결제 완료" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="shipping">{sample({ en: "Shipping", ko: "배송 중" })}</CheckboxGroupItem>
      <CheckboxGroupItem value="canceled">{sample({ en: "Canceled", ko: "취소" })}</CheckboxGroupItem>
    </CheckboxGroup>
  ),
};
