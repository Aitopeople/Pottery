import { Label } from "@/components/ui/label";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Label",
  component: Label,
  args: { children: sample({ en: "Order number", ko: "주문번호" }) },
};

export const Default = {};
