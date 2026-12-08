import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { sample } from "@/lib/sample";

export default { title: "Actions/Toggle Group", component: ToggleGroup };

export const Default = {
  render: () => (
    <ToggleGroup defaultValue={["list"]} aria-label={sample({ en: "View", ko: "보기 방식" })}>
      <ToggleGroupItem value="list">{sample({ en: "List", ko: "목록" })}</ToggleGroupItem>
      <ToggleGroupItem value="board">{sample({ en: "Board", ko: "보드" })}</ToggleGroupItem>
      <ToggleGroupItem value="calendar">{sample({ en: "Calendar", ko: "달력" })}</ToggleGroupItem>
    </ToggleGroup>
  ),
};
