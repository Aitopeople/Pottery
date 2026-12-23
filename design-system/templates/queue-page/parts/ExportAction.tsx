import { ExportDialog, exportDialogLabels, type ExportColumn, type ExportDialogLabels, type ExportDialogProps } from "@/components/ui/export-dialog";
import { useFormat } from "@/components/ui/pottery-provider";

export interface ExportActionProps {
  /** How many rows each choice exports: this page, everything the search found, the selected rows. */
  counts: { page: number; filtered: number; selected: number };
  columns: ExportColumn[];
  /** Personal data in the file: ask why, and set a password. */
  sensitive?: ExportDialogProps["sensitive"];
  /** An example of why people export, under the reason field. */
  reasonExample?: string;
  /** Make the file. Making, encrypting and downloading it is the product's job. */
  onExport: ExportDialogProps["onExport"];
}

const ko: Partial<ExportDialogLabels> = {
  trigger: "엑셀 다운로드",
  title: "엑셀 다운로드",
  description: "파일에 넣을 행과 열을 골라요.",
  scopeLegend: "행",
  scopes: { page: "이 페이지", filtered: "검색 결과 전체", selected: "선택한 행" },
  scopeCount: (count) => `${count}건`,
  columnsLegend: "열",
  allColumns: "모든 열",
  personal: "개인정보",
  columnsRequired: "열을 하나 이상 골라 주세요.",
  sensitiveLegend: "개인정보",
  sensitiveDescription: "파일에 개인정보가 들어가요. 내보낼 때마다 사유와 함께 기록돼요.",
  reason: "내보내는 사유",
  reasonRequired: "이 데이터를 내보내는 사유를 입력해 주세요.",
  password: "파일 비밀번호",
  passwordRule: "문자와 숫자를 섞어 8자 이상",
  passwordInvalid: "문자와 숫자를 섞어 8자 이상으로 정해 주세요.",
  passwordConfirm: "비밀번호 확인",
  passwordMismatch: "비밀번호가 서로 달라요. 같은 비밀번호를 한 번 더 입력해 주세요.",
  cancel: "닫기",
  submit: (count) => `${count}건 내보내기`,
  exporting: "내보내는 중…",
  exportingStatus: (count) => `${count}건을 파일로 만들고 있어요…`,
  stop: "멈추기",
  stopped: "내보내기를 멈췄어요. 준비되면 다시 내보내요.",
  failedTitle: "파일을 만들지 못했어요",
  failedDescription: "연결 상태를 확인하고 다시 시도해 주세요. 고른 내용은 그대로 있어요.",
  retry: "다시 시도",
  doneTitle: (count) => `${count}건을 내보냈어요`,
  doneDescription: "파일은 브라우저의 다운로드 목록에 있어요.",
  donePassword: "파일을 열 때 정한 비밀번호를 입력해요.",
  downloadAgain: "다시 받기",
  close: "닫기",
};

/**
 * Export, in the header: which rows (this page, the whole search, the selection), which columns, and, when
 * the file holds personal data, why and with what password. The dialog is the flow only; the product makes
 * the file. A queue exports what the search found, so the counts follow the search panel and the tab.
 */
export function ExportAction({ counts, columns, sensitive, reasonExample, onExport }: ExportActionProps) {
  const f = useFormat();
  const labels = f.text({ en: exportDialogLabels, ko });
  return (
    <ExportDialog
      scopes={[
        { value: "page", count: counts.page },
        { value: "filtered", count: counts.filtered },
        { value: "selected", count: counts.selected },
      ]}
      defaultScope="filtered"
      columns={columns}
      sensitive={sensitive}
      onExport={onExport}
      labels={reasonExample ? { ...labels, reasonPlaceholder: reasonExample } : labels}
    />
  );
}
