import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export default { title: "Actions/Toggle Group", component: ToggleGroup };

export const Default = {
  render: () => (
    <ToggleGroup defaultValue={["list"]} aria-label="보기 방식">
      <ToggleGroupItem value="list">목록</ToggleGroupItem>
      <ToggleGroupItem value="board">보드</ToggleGroupItem>
      <ToggleGroupItem value="calendar">달력</ToggleGroupItem>
    </ToggleGroup>
  ),
};
