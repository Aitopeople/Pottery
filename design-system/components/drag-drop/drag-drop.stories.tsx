import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DragDrop, Draggable, DragHandle, Droppable, Sortable as SortableList } from "@/components/ui/drag-drop";
import { sample } from "@/lib/sample";

export default { title: "Actions/Drag and Drop", component: DragDrop };

function Example({ disabled = false, handleOnly = false }: { disabled?: boolean; handleOnly?: boolean }) {
  const [items, setItems] = useState(["A", "B", "C"]);
  const [message, setMessage] = useState("");
  function move(id: string, beforeId: string | null) {
    const next = items.filter(item => item !== id);
    const index = beforeId === null ? next.length : next.indexOf(beforeId);
    next.splice(index, 0, id);
    setItems(next);
    setMessage(sample({ en: `${id} moved to position ${index + 1}`, ko: `${id} 항목을 ${index + 1}번째로 옮겼어요` }));
  }
  return (
    <DragDrop disabled={disabled} onMove={({ id, beforeId }) => move(id, beforeId)}>
      <SortableList zoneId="items" className="flex flex-col gap-xs">
        {items.map((id, i) => (
          <Draggable key={id} itemId={id} handleOnly={handleOnly} preview={<div className="p-sm">{id}</div>}>
            <div className="flex flex-wrap items-center gap-xs rounded-lg bg-surface-subtle p-xs">
              <div className="flex grow items-center gap-xs">
                <DragHandle>⠿</DragHandle>
                <span>{id}</span>
              </div>
              <div className="ms-auto flex max-w-full flex-wrap justify-end gap-xs">
                <Button className="max-w-full" size="sm" variant="secondary" disabled={disabled || !i} focusableWhenDisabled
                  aria-label={sample({ en: `Move ${id} up`, ko: `${id} 위로 이동` })}
                  onClick={() => move(id, items[i - 1])}>{sample({ en: "Up", ko: "위로" })}</Button>
                <Button className="max-w-full" size="sm" variant="secondary" disabled={disabled || i === items.length - 1} focusableWhenDisabled
                  aria-label={sample({ en: `Move ${id} down`, ko: `${id} 아래로 이동` })}
                  onClick={() => move(id, items[i + 2] ?? null)}>{sample({ en: "Down", ko: "아래로" })}</Button>
              </div>
            </div>
          </Draggable>
        ))}
      </SortableList>
      <span role="status" className="sr-only">{message}</span>
    </DragDrop>
  );
}

function Zones() {
  const [location, setLocation] = useState("A");
  const next = location === "A" ? "B" : "A";
  const label = sample({ en: "Item", ko: "항목" });
  return (
    <DragDrop onMove={({ to }) => setLocation(to)}>
      <div className="grid grid-cols-2 gap-sm">
        {["A", "B"].map(id => (
          <Droppable key={id} zoneId={id}>
            <div className="flex h-full flex-col gap-xs rounded-lg bg-surface-subtle p-sm">
              <span className="text-label-sm text-fg-subtle">{id}</span>
              {location === id && (
                <Draggable itemId="item" preview={<div className="p-sm">{label}</div>}>
                  <div className="flex items-center gap-xs rounded-md bg-surface p-sm">
                    <DragHandle>⠿</DragHandle>{label}
                  </div>
                </Draggable>
              )}
            </div>
          </Droppable>
        ))}
      </div>
      <Button className="mt-sm" onClick={() => setLocation(next)}>
        {sample({ en: `Move to ${next}`, ko: `${next}(으)로 이동` })}
      </Button>
      <span role="status" className="sr-only">{label} {location}</span>
    </DragDrop>
  );
}

export const Default = { render: () => <Zones /> };
export const Sortable = {
  render: () => <Example />,
  keyboardFlow: () => {
    const down = { role: "button", name: sample({ en: "Move A down", ko: "A 아래로 이동" }) };
    const up = { role: "button", name: sample({ en: "Move A up", ko: "A 위로 이동" }) };
    return [
      { press: "Tab" }, { expectFocus: up }, { press: "Tab" }, { expectFocus: down },
      { press: "Enter" }, { expectFocus: down },
      { press: "Shift+Tab" }, { expectFocus: up }, { press: "Shift+Tab" },
      { expectFocus: { role: "button", name: sample({ en: "Move B down", ko: "B 아래로 이동" }) } },
      { press: "Tab" }, { expectFocus: up }, { press: "Enter" }, { expectFocus: up },
    ];
  },
};
export const HandleOnly = { render: () => <Example handleOnly /> };
export const Disabled = { render: () => <Example disabled /> };
