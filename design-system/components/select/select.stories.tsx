import { Select } from "@/components/ui/select";

const statuses = [
  { label: "결제 완료", value: "paid" },
  { label: "배송 중", value: "shipping" },
  { label: "배송 완료", value: "delivered" },
  { label: "취소", value: "canceled" },
];

export default {
  title: "Forms/Select",
  component: Select,
  args: { options: statuses, placeholder: "주문 상태", "aria-label": "주문 상태" },
};

export const Default = {};
export const WithValue = { args: { defaultValue: "shipping" } };
export const Disabled = { args: { disabled: true } };
export const Open = {
  args: {
    defaultOpen: true,
    defaultValue: "paid",
    options: [...statuses, { label: "반품 완료", value: "returned", disabled: true }],
  },
};
export const FocusVisible = { args: { autoFocus: true } };
