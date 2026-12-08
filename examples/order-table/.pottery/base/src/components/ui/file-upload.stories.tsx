import * as React from "react";
import { FileUpload } from "@/components/ui/file-upload";
import { sample } from "@/lib/sample";

const labels = sample({
  en: undefined,
  ko: {
    prompt: "파일을 끌어다 놓거나 눌러서 고른다",
    anyType: "모든 형식",
    maxSize: (mb: number) => `최대 ${mb}MB`,
    tooBig: (names: string, mb: number) => `${names}: ${mb}MB를 넘는다`,
    remove: (name: string) => `${name} 삭제`,
  },
});

export default {
  title: "Forms/File Upload",
  component: FileUpload,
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
  new File([sample({ en: "order,status", ko: "주문번호,상태" })], sample({ en: "orders_2026-12.csv", ko: "주문내역_2026-12.csv" }), { type: "text/csv" }),
  new File([new Uint8Array(2 * 1024 * 1024)], sample({ en: "settlement_november.xlsx", ko: "정산서_11월.xlsx" })),
];

export const WithFiles = { args: { defaultFiles: attached } };
export const FocusVisible = { args: { autoFocus: true } };

/** Picks a file over the limit on mount, the way a person would through the file dialog. */
function PickTooLarge() {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const input = ref.current?.querySelector<HTMLInputElement>("input[type=file]");
    if (!input) return;
    Object.defineProperty(input, "files", { configurable: true, value: [new File([new Uint8Array(2 * 1024 * 1024)], sample({ en: "shipments_all.xlsx", ko: "출고내역_전체.xlsx" }))] });
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, []);
  return (
    <div ref={ref}>
      <FileUpload accept=".csv,.xlsx" maxSizeMB={1} labels={labels} className="max-w-[28rem]" />
    </div>
  );
}

export const TooLarge = { render: () => <PickTooLarge /> };
