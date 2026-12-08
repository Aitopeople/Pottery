import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from "@/components/ui/toolbar";

export default { title: "Actions/Toolbar", component: Toolbar };

export const Default = {
  render: () => (
    <Toolbar aria-label="주문 일괄 작업">
      <ToolbarGroup>
        <ToolbarButton>송장 출력</ToolbarButton>
        <ToolbarButton>상태 변경</ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton>내보내기</ToolbarButton>
    </Toolbar>
  ),
};

export const Disabled = {
  render: () => (
    <Toolbar aria-label="주문 일괄 작업">
      <ToolbarButton>송장 출력</ToolbarButton>
      <ToolbarButton disabled>상태 변경</ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton>내보내기</ToolbarButton>
    </Toolbar>
  ),
};

export const FocusVisible = {
  render: () => (
    <Toolbar aria-label="주문 일괄 작업">
      <ToolbarButton autoFocus>송장 출력</ToolbarButton>
      <ToolbarButton>상태 변경</ToolbarButton>
    </Toolbar>
  ),
};
