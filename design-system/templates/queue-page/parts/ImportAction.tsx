import { ImportDialog, importDialogLabels, type ImportDialogLabels, type ImportDialogProps } from "@/components/ui/import-dialog";
import { useFormat } from "@/components/ui/pottery-provider";

export interface ImportActionProps {
  /** What the file adds or changes in bulk: the dialog's title and one line under it. */
  title: string;
  description: string;
  /** Read the file, save its rows and report how many succeeded and failed. Parsing it is the product's job. */
  onImport: ImportDialogProps["onImport"];
  onDownloadTemplate?: ImportDialogProps["onDownloadTemplate"];
  /** Open with this file chosen: for a story of what an import reports. */
  defaultFile?: File;
}

const ko: Partial<ImportDialogLabels> = {
  trigger: "엑셀 업로드",
  templateStep: "양식 채우기",
  templateHint: "양식의 열은 그대로 두고, 한 행에 한 건씩 적어요.",
  downloadTemplate: "양식 내려받기",
  downloadingTemplate: "내려받는 중…",
  templateFailed: "양식을 내려받지 못했어요. 다시 시도해 주세요.",
  fileStep: "파일 고르기",
  fileRequired: "가져올 파일을 골라 주세요.",
  cancel: "닫기",
  submit: "파일 가져오기",
  importing: "가져오는 중…",
  importingStatus: (fileName) => `${fileName} 가져오는 중…`,
  stop: "멈추기",
  stopped: "가져오기를 멈췄어요. 이미 저장된 행이 있을 수 있으니 목록을 확인하고 다시 가져와 주세요.",
  failedTitle: "파일을 올리지 못했어요",
  failedDescription: "연결 상태를 확인하고 다시 시도해 주세요. 고른 파일은 그대로 있어요.",
  retry: "다시 시도",
  unreadableTitle: "파일을 읽지 못했어요",
  unreadableDescription: "양식을 내려받아 행을 옮겨 적은 뒤, 그 파일을 가져와 주세요.",
  emptyTitle: "파일에 가져올 행이 없어요",
  emptyDescription: "양식의 머리글 아래에 행을 적고 다시 가져와 주세요.",
  successTitle: (succeeded) => `${succeeded}건을 가져왔어요`,
  partialTitle: (succeeded, failed) => `${succeeded}건을 가져왔어요. ${failed}건은 가져오지 못했어요`,
  allFailedTitle: (failed) => `${failed}건 모두 가져오지 못했어요`,
  failuresDescription: "실패한 행을 내려받으면 행마다 사유가 적혀 있어요. 그 파일에서 고친 뒤 가져와 주세요.",
  downloadFailures: "실패한 행 내려받기",
  downloadFailuresFailed: "실패한 행을 내려받지 못했어요. 다시 시도해 주세요.",
  importAnother: "다른 파일 가져오기",
  close: "닫기",
  fileUpload: {
    prompt: "파일을 끌어다 놓거나 눌러서 골라요",
    anyType: "모든 형식",
    maxSize: (mb) => `최대 ${mb}MB`,
    tooMany: "파일을 한 개만 선택해 주세요.",
    wrongType: (names, accept) => `${names} 파일은 지원하지 않아요. ${accept} 형식을 선택해 주세요.`,
    tooBig: (names, mb) => `${names}: ${mb}MB를 넘어요`,
    remove: (name) => `${name} 삭제`,
  },
};

/**
 * Import, in the header: fill in the template, choose the file, and see how many rows went in and which did
 * not. Some rows failing does not fail the file: the rest are saved, and the failed rows download with their
 * reasons to fix and import again. The dialog is the flow only; the product reads and saves the file.
 */
export function ImportAction({ title, description, onImport, onDownloadTemplate, defaultFile }: ImportActionProps) {
  const f = useFormat();
  const labels = f.text({ en: importDialogLabels, ko });
  return (
    <ImportDialog
      accept=".xlsx,.csv"
      onImport={onImport}
      onDownloadTemplate={onDownloadTemplate}
      defaultFile={defaultFile}
      defaultOpen={defaultFile !== undefined}
      labels={{ ...labels, title, description }}
    />
  );
}
