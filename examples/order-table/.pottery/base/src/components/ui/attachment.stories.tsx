import { Attachment } from "@/components/ui/attachment";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Attachment",
  component: Attachment,
  args: {
    name: sample({ en: "orders_1207.xlsx", ko: "주문내역_1207.xlsx" }),
    size: "48 KB",
    labels: sample({ en: undefined, ko: { uploading: (progress: number) => `올리는 중 ${progress}%`, remove: (name: string) => `${name} 제거` } }),
  },
};

export const Default = {};
export const Uploading = { args: { progress: 42 } };

export const Removable = { args: { onRemove: () => {} } };

export const FocusVisible = { args: { onRemove: () => {}, autoFocus: true } };
