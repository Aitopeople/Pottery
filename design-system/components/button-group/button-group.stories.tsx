import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { sample } from "@/lib/sample";

export default { title: "Actions/Button Group", component: ButtonGroup };

export const Default = {
  render: () => (
    <ButtonGroup aria-label={sample({ en: "Document actions", ko: "문서 작업" })}>
      <Button variant="secondary">{sample({ en: "Print", ko: "인쇄" })}</Button>
      <Button variant="secondary">{sample({ en: "Copy", ko: "복사" })}</Button>
      <Button variant="secondary">{sample({ en: "Export", ko: "내보내기" })}</Button>
    </ButtonGroup>
  ),
};

export const Disabled = {
  render: () => (
    <ButtonGroup aria-label={sample({ en: "Document actions", ko: "문서 작업" })}>
      <Button variant="secondary">{sample({ en: "Print", ko: "인쇄" })}</Button>
      <Button variant="secondary">{sample({ en: "Copy", ko: "복사" })}</Button>
      <Button variant="secondary" disabled>
        {sample({ en: "Export", ko: "내보내기" })}
      </Button>
    </ButtonGroup>
  ),
};

export const FocusVisible = {
  render: () => (
    <ButtonGroup aria-label={sample({ en: "Document actions", ko: "문서 작업" })}>
      <Button variant="secondary">{sample({ en: "Print", ko: "인쇄" })}</Button>
      <Button variant="secondary" autoFocus>
        {sample({ en: "Copy", ko: "복사" })}
      </Button>
      <Button variant="secondary">{sample({ en: "Export", ko: "내보내기" })}</Button>
    </ButtonGroup>
  ),
};

export const SeparateActions = {
  render: () => (
    <ButtonGroup joined={false} className="gap-xs" aria-label={sample({ en: "Draft actions", ko: "초안 작업" })}>
      <Button variant="ghost">{sample({ en: "Cancel", ko: "취소" })}</Button>
      <Button variant="soft">{sample({ en: "Preview", ko: "미리보기" })}</Button>
      <Button>{sample({ en: "Publish", ko: "게시" })}</Button>
    </ButtonGroup>
  ),
};
