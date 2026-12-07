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
