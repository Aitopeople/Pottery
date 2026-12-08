import { Textarea } from "@/components/ui/textarea";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Textarea",
  component: Textarea,
  args: { placeholder: sample({ en: "Delivery note", ko: "배송 메모" }), "aria-label": sample({ en: "Delivery note", ko: "배송 메모" }), rows: 3 },
};

export const Default = {};
export const Disabled = { args: { disabled: true } };
