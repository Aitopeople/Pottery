import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { sample } from "@/lib/sample";

export default { title: "Actions/Button Group", component: ButtonGroup };

export const Default = {
  render: () => (
    <ButtonGroup aria-label={sample({ en: "Period", ko: "기간" })}>
      <Button variant="secondary">{sample({ en: "Today", ko: "오늘" })}</Button>
      <Button variant="secondary">{sample({ en: "This week", ko: "이번 주" })}</Button>
      <Button variant="secondary">{sample({ en: "This month", ko: "이번 달" })}</Button>
    </ButtonGroup>
  ),
};

export const Disabled = {
  render: () => (
    <ButtonGroup aria-label={sample({ en: "Period", ko: "기간" })}>
      <Button variant="secondary">{sample({ en: "Today", ko: "오늘" })}</Button>
      <Button variant="secondary">{sample({ en: "This week", ko: "이번 주" })}</Button>
      <Button variant="secondary" disabled>
        {sample({ en: "This month", ko: "이번 달" })}
      </Button>
    </ButtonGroup>
  ),
};

export const FocusVisible = {
  render: () => (
    <ButtonGroup aria-label={sample({ en: "Period", ko: "기간" })}>
      <Button variant="secondary">{sample({ en: "Today", ko: "오늘" })}</Button>
      <Button variant="secondary" autoFocus>
        {sample({ en: "This week", ko: "이번 주" })}
      </Button>
      <Button variant="secondary">{sample({ en: "This month", ko: "이번 달" })}</Button>
    </ButtonGroup>
  ),
};
