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
