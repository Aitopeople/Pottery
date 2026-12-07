import { FileUpload } from "@/components/ui/file-upload";

export default {
  title: "Forms/File Upload",
  component: FileUpload,
  args: { accept: ".csv,.xlsx", maxSizeMB: 10, className: "max-w-[28rem]" },
};

export const Default = {};
export const Single = { args: { multiple: false } };
