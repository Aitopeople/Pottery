import { Attachment } from "@/components/ui/attachment";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Attachment",
  component: Attachment,
  args: { name: sample({ en: "orders_1207.xlsx", ko: "주문내역_1207.xlsx" }), size: "48 KB" },
};

export const Default = {};
export const Uploading = { args: { progress: 42 } };
