import { Select } from "@/components/ui/select";

const statuses = [
  { label: "결제 완료", value: "paid" },
  { label: "배송 중", value: "shipping" },
  { label: "배송 완료", value: "delivered" },
  { label: "취소", value: "canceled" },
];

export default {
  title: "Components/Select",
  component: Select,
  args: { options: statuses, placeholder: "주문 상태", "aria-label": "주문 상태" },
};

export const Default = {};
export const WithValue = { args: { defaultValue: "shipping" } };
export const Disabled = { args: { disabled: true } };
