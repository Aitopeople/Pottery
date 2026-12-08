import * as React from "react";
import { FileUpload } from "@/components/ui/file-upload";

export default {
  title: "Forms/File Upload",
  component: FileUpload,
  args: { accept: ".csv,.xlsx", maxSizeMB: 10, className: "max-w-[28rem]" },
};

export const Default = {};
export const Single = { args: { multiple: false } };

const attached = [new File(["주문번호,상태"], "주문내역_2026-12.csv", { type: "text/csv" }), new File([new Uint8Array(2 * 1024 * 1024)], "정산서_11월.xlsx")];

export const WithFiles = { args: { defaultFiles: attached } };
export const FocusVisible = { args: { autoFocus: true } };

/** Picks a file over the limit on mount, the way a person would through the file dialog. */
function PickTooLarge() {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const input = ref.current?.querySelector<HTMLInputElement>("input[type=file]");
    if (!input) return;
    Object.defineProperty(input, "files", { configurable: true, value: [new File([new Uint8Array(2 * 1024 * 1024)], "출고내역_전체.xlsx")] });
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, []);
  return (
    <div ref={ref}>
      <FileUpload accept=".csv,.xlsx" maxSizeMB={1} className="max-w-[28rem]" />
    </div>
  );
}

export const TooLarge = { render: () => <PickTooLarge /> };
