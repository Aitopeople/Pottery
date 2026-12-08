import { FileUpload } from "@/components/ui/file-upload";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/File Upload",
  component: FileUpload,
  args: {
    accept: ".csv,.xlsx",
    maxSizeMB: 10,
    labels: sample({
      en: undefined,
      ko: {
        prompt: "파일을 끌어다 놓거나 눌러서 고른다",
        anyType: "모든 형식",
        maxSize: (mb: number) => `최대 ${mb}MB`,
        tooBig: (names: string, mb: number) => `${names}: ${mb}MB를 넘는다`,
        remove: (name: string) => `${name} 삭제`,
      },
    }),
    className: "max-w-[28rem]",
  },
};

export const Default = {};
export const Single = { args: { multiple: false } };
