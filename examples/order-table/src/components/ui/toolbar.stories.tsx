import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from "@/components/ui/toolbar";
import { sample } from "@/lib/sample";

export default { title: "Actions/Toolbar", component: Toolbar };

export const Default = {
  render: () => (
    <Toolbar aria-label={sample({ en: "Bulk order actions", ko: "주문 일괄 작업" })}>
      <ToolbarGroup>
        <ToolbarButton>{sample({ en: "Print labels", ko: "송장 출력" })}</ToolbarButton>
        <ToolbarButton>{sample({ en: "Change status", ko: "상태 변경" })}</ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton>{sample({ en: "Export", ko: "내보내기" })}</ToolbarButton>
    </Toolbar>
  ),
};

export const Disabled = {
  render: () => (
    <Toolbar aria-label={sample({ en: "Bulk order actions", ko: "주문 일괄 작업" })}>
      <ToolbarButton>{sample({ en: "Print labels", ko: "송장 출력" })}</ToolbarButton>
      <ToolbarButton disabled>{sample({ en: "Change status", ko: "상태 변경" })}</ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton>{sample({ en: "Export", ko: "내보내기" })}</ToolbarButton>
    </Toolbar>
  ),
};

export const FocusVisible = {
  render: () => (
    <Toolbar aria-label={sample({ en: "Bulk order actions", ko: "주문 일괄 작업" })}>
      <ToolbarButton autoFocus>{sample({ en: "Print labels", ko: "송장 출력" })}</ToolbarButton>
      <ToolbarButton>{sample({ en: "Change status", ko: "상태 변경" })}</ToolbarButton>
    </Toolbar>
  ),
};

/** Tools stacked in a column; `↑` and `↓` move between them and the separator runs across. */
export const Vertical = {
  render: () => (
    <Toolbar orientation="vertical" aria-label={sample({ en: "Bulk order actions", ko: "주문 일괄 작업" })} className="w-fit">
      <ToolbarGroup>
        <ToolbarButton>{sample({ en: "Print labels", ko: "송장 출력" })}</ToolbarButton>
        <ToolbarButton>{sample({ en: "Change status", ko: "상태 변경" })}</ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton>{sample({ en: "Export", ko: "내보내기" })}</ToolbarButton>
    </Toolbar>
  ),
};
