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

export const Multiple = {
  render: () => (
    <ToggleGroup multiple defaultValue={["bold", "underline"]} aria-label="글자 서식">
      <ToggleGroupItem value="bold">굵게</ToggleGroupItem>
      <ToggleGroupItem value="italic">기울임</ToggleGroupItem>
      <ToggleGroupItem value="underline">밑줄</ToggleGroupItem>
    </ToggleGroup>
  ),
};

export const Disabled = {
  render: () => (
    <ToggleGroup defaultValue={["list"]} disabled aria-label="보기 방식">
      <ToggleGroupItem value="list">목록</ToggleGroupItem>
      <ToggleGroupItem value="board">보드</ToggleGroupItem>
      <ToggleGroupItem value="calendar">달력</ToggleGroupItem>
    </ToggleGroup>
  ),
};

export const FocusVisible = {
  render: () => (
    <ToggleGroup defaultValue={["list"]} aria-label="보기 방식">
      <ToggleGroupItem value="list" autoFocus>
        목록
      </ToggleGroupItem>
      <ToggleGroupItem value="board">보드</ToggleGroupItem>
      <ToggleGroupItem value="calendar">달력</ToggleGroupItem>
    </ToggleGroup>
  ),
};
