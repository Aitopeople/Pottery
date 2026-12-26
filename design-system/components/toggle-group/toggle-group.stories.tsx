import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { sample } from "@/lib/sample";

export default { title: "Actions/Toggle Group", component: ToggleGroup };

export const Default = {
  keyboardFlow: () => {
    const board = { role: "button", name: sample({ en: "Board", ko: "보드" }) };
    return [
      { press: "Tab" }, { expectFocus: { role: "button", name: sample({ en: "List", ko: "목록" }), pressed: true } },
      { press: "ArrowRight" }, { expectFocus: { ...board, pressed: false } },
      { press: "Space" }, { expectFocus: { ...board, pressed: true } },
    ];
  },
  args: { multiple: false, disabled: false },
  render: (args: import("react").ComponentProps<typeof ToggleGroup>) => (
    <ToggleGroup {...args} defaultValue={["list"]} aria-label={sample({ en: "View", ko: "보기 방식" })}>
      <ToggleGroupItem value="list">{sample({ en: "List", ko: "목록" })}</ToggleGroupItem>
      <ToggleGroupItem value="board">{sample({ en: "Board", ko: "보드" })}</ToggleGroupItem>
      <ToggleGroupItem value="calendar">{sample({ en: "Calendar", ko: "달력" })}</ToggleGroupItem>
    </ToggleGroup>
  ),
};

export const Multiple = {
  tags: ["reflow"],
  render: () => (
    <ToggleGroup multiple defaultValue={["bold", "underline"]} aria-label={sample({ en: "Text formatting", ko: "글자 서식" })}>
      <ToggleGroupItem value="bold">{sample({ en: "Bold", ko: "굵게" })}</ToggleGroupItem>
      <ToggleGroupItem value="italic">{sample({ en: "Italic", ko: "기울임" })}</ToggleGroupItem>
      <ToggleGroupItem value="underline">{sample({ en: "Underline", ko: "밑줄" })}</ToggleGroupItem>
    </ToggleGroup>
  ),
};

export const Vertical = {
  keyboardFlow: () => [
    { press: "Tab" }, { press: "ArrowDown" }, { expectFocus: { role: "button", name: sample({ en: "Board", ko: "보드" }) } },
  ],
  render: () => (
    <ToggleGroup orientation="vertical" defaultValue={["list"]} aria-label={sample({ en: "View", ko: "보기 방식" })}>
      <ToggleGroupItem value="list">{sample({ en: "List", ko: "목록" })}</ToggleGroupItem>
      <ToggleGroupItem value="board">{sample({ en: "Board", ko: "보드" })}</ToggleGroupItem>
      <ToggleGroupItem value="calendar">{sample({ en: "Calendar", ko: "달력" })}</ToggleGroupItem>
    </ToggleGroup>
  ),
};

export const Disabled = {
  render: () => (
    <ToggleGroup defaultValue={["list"]} disabled aria-label={sample({ en: "View", ko: "보기 방식" })}>
      <ToggleGroupItem value="list">{sample({ en: "List", ko: "목록" })}</ToggleGroupItem>
      <ToggleGroupItem value="board">{sample({ en: "Board", ko: "보드" })}</ToggleGroupItem>
      <ToggleGroupItem value="calendar">{sample({ en: "Calendar", ko: "달력" })}</ToggleGroupItem>
    </ToggleGroup>
  ),
};

export const FocusVisible = {
  render: () => (
    <ToggleGroup defaultValue={["list"]} aria-label={sample({ en: "View", ko: "보기 방식" })}>
      <ToggleGroupItem value="list" autoFocus>
        {sample({ en: "List", ko: "목록" })}
      </ToggleGroupItem>
      <ToggleGroupItem value="board">{sample({ en: "Board", ko: "보드" })}</ToggleGroupItem>
      <ToggleGroupItem value="calendar">{sample({ en: "Calendar", ko: "달력" })}</ToggleGroupItem>
    </ToggleGroup>
  ),
};

/** `required`: pressing the pressed view again keeps it pressed, so one view is always chosen. */
export const Required = {
  render: () => (
    <ToggleGroup required defaultValue={["list"]} aria-label={sample({ en: "View", ko: "보기 방식" })}>
      <ToggleGroupItem value="list">{sample({ en: "List", ko: "목록" })}</ToggleGroupItem>
      <ToggleGroupItem value="board">{sample({ en: "Board", ko: "보드" })}</ToggleGroupItem>
      <ToggleGroupItem value="calendar">{sample({ en: "Calendar", ko: "달력" })}</ToggleGroupItem>
    </ToggleGroup>
  ),
};
