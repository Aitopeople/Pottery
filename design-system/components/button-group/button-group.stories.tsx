import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

export default { title: "Actions/Button Group", component: ButtonGroup };

export const Default = {
  render: () => (
    <ButtonGroup aria-label="기간">
      <Button variant="secondary">오늘</Button>
      <Button variant="secondary">이번 주</Button>
      <Button variant="secondary">이번 달</Button>
    </ButtonGroup>
  ),
};

export const Disabled = {
  render: () => (
    <ButtonGroup aria-label="기간">
      <Button variant="secondary">오늘</Button>
      <Button variant="secondary">이번 주</Button>
      <Button variant="secondary" disabled>
        이번 달
      </Button>
    </ButtonGroup>
  ),
};

export const FocusVisible = {
  render: () => (
    <ButtonGroup aria-label="기간">
      <Button variant="secondary">오늘</Button>
      <Button variant="secondary" autoFocus>
        이번 주
      </Button>
      <Button variant="secondary">이번 달</Button>
    </ButtonGroup>
  ),
};
