import { Textarea } from "@/components/ui/textarea";

export default {
  title: "Forms/Textarea",
  component: Textarea,
  args: { placeholder: "배송 메모", "aria-label": "배송 메모", rows: 3 },
};

export const Default = {};
export const Disabled = { args: { disabled: true } };
