import { Attachment } from "@/components/ui/attachment";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Attachment",
  component: Attachment,
  argTypes: {
    progress: { control: { type: "number", min: 0, max: 100 } },
  },
  args: {
    name: sample({ en: "schedule", ko: "일정표" }) + ".xlsx",
    size: "48 KB",
    labels: sample({ en: undefined, ko: { uploading: (progress: number) => `올리는 중 ${progress}%`, remove: (name: string) => `${name} 제거` } }),
  },
};

export const Default = {};
export const NoExtension = { args: { name: "README", size: "2 KB" } };
export const Uploading = { args: { progress: 42 } };

export const Removable = { tags: ["reflow"], args: { onRemove: () => {} } };

export const FocusVisible = { args: { onRemove: () => {}, autoFocus: true } };
