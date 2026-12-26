import * as React from "react";
import { FileUpload } from "@/components/ui/file-upload";
import { sample } from "@/lib/sample";

const labels = sample({
  en: undefined,
  ko: {
    prompt: "파일을 끌어다 놓거나 눌러서 고른다",
    anyType: "모든 형식",
    maxSize: (mb: number) => `최대 ${mb}MB`,
    tooMany: "파일을 한 개만 선택해 주세요.",
    wrongType: (names: string, accept: string) => `${names} 파일은 지원하지 않아요. ${accept} 형식을 선택해 주세요.`,
    tooBig: (names: string, mb: number) => `${names}: ${mb}MB를 넘는다`,
    remove: (name: string) => `${name} 삭제`,
  },
});

export default {
  title: "Forms/File Upload",
  component: FileUpload,
  argTypes: {
    maxSizeMB: { control: { type: "number", min: 1, max: 1024 } },
  },
  args: {
    accept: ".csv,.xlsx",
    maxSizeMB: 10,
    labels,
    className: "max-w-[28rem]",
  },
};

export const Default = {};
export const Single = { args: { multiple: false } };

const attached = [
  new File([sample({ en: "task,status", ko: "작업,상태" })], sample({ en: "weekly-orders-and-delivery-status-december", ko: "12월_주문별_배송현황_및_미처리_작업목록" }) + ".csv", { type: "text/csv" }),
  new File([new Uint8Array(2 * 1024 * 1024)], sample({ en: "schedule", ko: "일정표" }) + ".xlsx"),
];

export const WithFiles = { tags: ["reflow"], args: { defaultFiles: attached } };
export const Disabled = { args: { disabled: true, defaultFiles: attached.slice(0, 1) } };
export const FocusVisible = { args: { autoFocus: true } };

/** Picks a file over the limit on mount, the way a person would through the file dialog. */
function PickTooLarge() {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const input = ref.current?.querySelector<HTMLInputElement>("input[type=file]");
    if (!input) return;
    Object.defineProperty(input, "files", { configurable: true, value: [new File([new Uint8Array(2 * 1024 * 1024)], sample({ en: "report", ko: "보고서" }) + ".xlsx")] });
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, []);
  return (
    <div ref={ref}>
      <FileUpload accept=".csv,.xlsx" maxSizeMB={1} labels={labels} className="max-w-[28rem]" />
    </div>
  );
}

export const TooLarge = { render: () => <PickTooLarge /> };
