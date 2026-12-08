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
