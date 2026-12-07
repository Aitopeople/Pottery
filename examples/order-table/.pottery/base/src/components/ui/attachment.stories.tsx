import { Attachment } from "@/components/ui/attachment";

export default {
  title: "AI/Attachment",
  component: Attachment,
  args: { name: "주문내역_1207.xlsx", size: "48 KB" },
};

export const Default = {};
export const Uploading = { args: { progress: 42 } };
