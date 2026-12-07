import { CheckboxGroup, CheckboxGroupItem } from "@/components/ui/checkbox-group";

export default {
  title: "Forms/Checkbox Group",
  component: CheckboxGroup,
};

export const Default = {
  render: () => (
    <CheckboxGroup defaultValue={["paid"]} aria-label="표시할 상태">
      <CheckboxGroupItem value="paid">결제 완료</CheckboxGroupItem>
      <CheckboxGroupItem value="shipping">배송 중</CheckboxGroupItem>
      <CheckboxGroupItem value="canceled">취소</CheckboxGroupItem>
    </CheckboxGroup>
  ),
};
