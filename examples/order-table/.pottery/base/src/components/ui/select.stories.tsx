import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { sample } from "@/lib/sample";

const statuses = [
  { label: sample({ en: "Paid", ko: "결제 완료" }), value: "paid" },
  { label: sample({ en: "Shipping", ko: "배송 중" }), value: "shipping" },
  { label: sample({ en: "Delivered", ko: "배송 완료" }), value: "delivered" },
  { label: sample({ en: "Canceled", ko: "취소" }), value: "canceled" },
];

export default {
  title: "Forms/Select",
  component: Select,
  args: {
    options: statuses,
    placeholder: sample({ en: "Order status", ko: "주문 상태" }),
    "aria-label": sample({ en: "Order status", ko: "주문 상태" }),
  },
};

export const Default = {};
export const WithValue = { args: { defaultValue: "shipping" } };
export const Disabled = { args: { disabled: true } };
export const Open = {
  args: {
    defaultOpen: true,
    defaultValue: "paid",
    options: [...statuses, { label: sample({ en: "Returned", ko: "반품 완료" }), value: "returned", disabled: true }],
  },
};
export const FocusVisible = { args: { autoFocus: true } };

/** Inside an invalid Field the trigger gets the danger border. */
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Order status", ko: "주문 상태" })}</FieldLabel>
      <Select options={statuses} placeholder={sample({ en: "Order status", ko: "주문 상태" })} aria-label={sample({ en: "Order status", ko: "주문 상태" })} />
      <FieldError match>{sample({ en: "Choose an order status", ko: "주문 상태를 고른다" })}</FieldError>
    </Field>
  ),
};
