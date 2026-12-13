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
