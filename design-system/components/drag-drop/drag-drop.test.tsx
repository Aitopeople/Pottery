import { afterEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { applyDragMove, DragDrop, Draggable, DragHandle, Droppable, Sortable, type DragMove } from "./drag-drop";

const original = Object.getOwnPropertyDescriptor(document, "elementFromPoint");
afterEach(() => {
  if (original) Object.defineProperty(document, "elementFromPoint", original);
  else Reflect.deleteProperty(document, "elementFromPoint");
});
const pointer = { pointerId: 1, pointerType: "mouse", button: 0, isPrimary: true, clientX: 1, clientY: 1 };
const ghost = () => document.querySelector('[data-slot="drag-overlay"]');
const item = (id: string) => document.querySelector<HTMLElement>(`[data-drag-item="${id}"]`)!;
const zone = (id: string) => document.querySelector<HTMLElement>(`[data-drop-zone="${id}"]`)!;
const pointTo = (el: Element) => Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => el });
function start(el: Element = item("a"), pointerType = "mouse", y = 10) {
  fireEvent.pointerDown(el, { ...pointer, pointerType });
  fireEvent.pointerMove(document, { ...pointer, pointerType, clientY: y });
}
function release(y = 10) {
  fireEvent.pointerUp(document, { ...pointer, clientY: y });
}
function setup() {
  const onMove = vi.fn();
  const canDrop = vi.fn((_move: DragMove) => true);
  function board(locked = false) {
    return (
      <DragDrop onMove={onMove} canDrop={canDrop}>
        <Sortable zoneId="one">
          <Draggable itemId="a" disabled={locked} preview="Preview A">
            <DragHandle>Grip</DragHandle>
            <button>Action</button><input /><span data-no-drag="">Ignore</span>
          </Draggable>
          <Draggable itemId="b" preview="Preview B">B</Draggable>
        </Sortable>
        <Sortable zoneId="two"><Draggable itemId="c" preview="Preview C">C</Draggable></Sortable>
        <Droppable zoneId="empty">Empty</Droppable>
        <Droppable zoneId="blocked" disabled>Locked</Droppable>
      </DragDrop>
    );
  }
  const { rerender, unmount } = render(<>{board()}<DragDrop onMove={onMove}><Droppable zoneId="other">Other</Droppable></DragDrop></>);
  for (const [id, top] of [["a", 0], ["b", 80], ["c", 0]] as const) {
    const rect = new DOMRect(0, top, 120, 80);
    Object.assign(item(id), { getClientRects: () => [rect], getBoundingClientRect: () => rect });
  }
  pointTo(zone("two"));
  return { onMove, canDrop, lock: () => rerender(<>{board(true)}</>), unmount };
}

it("previews only the source, marks the insertion boundary and commits once on release", async () => {
  const { onMove } = setup();
  fireEvent.pointerDown(item("a"), pointer);
  fireEvent.blur(screen.getByRole("textbox"));
  fireEvent.pointerMove(document, { ...pointer, clientY: 10 });
  expect(ghost()?.textContent).toBe("Preview A");
  expect(ghost()?.hasAttribute("inert")).toBe(true);
  await waitFor(() => expect(item("c").querySelector('[data-drop-indicator="start"]')).toBeTruthy());
  fireEvent.pointerUp(document, { ...pointer, pointerId: 2 });
  expect(onMove).not.toHaveBeenCalled();
  release();
  release();
  expect(onMove).toHaveBeenCalledExactlyOnceWith({ id: "a", from: "one", to: "two", beforeId: "c" });
  expect(ghost()).toBeNull();
});

it("ignores controls, small motions, touch scrolling, other boards and disabled zones", () => {
  const { onMove } = setup();
  for (const el of [screen.getByRole("button"), screen.getByRole("textbox"), screen.getByText("Ignore")]) {
    start(el);
    release();
  }
  start(item("a"), "mouse", 4);
  release();
  start(item("a"), "touch");
  release();
  for (const id of ["blocked", "other", "one"]) {
    pointTo(zone(id));
    start();
    release();
  }
  expect(onMove).not.toHaveBeenCalled();
  pointTo(zone("empty"));
  start(screen.getByText("Grip"), "touch");
  release();
  expect(onMove).toHaveBeenCalledExactlyOnceWith({ id: "a", from: "one", to: "empty", beforeId: null });
});

it("rechecks the pointer and policy on release and permits same-zone reordering", () => {
  const { onMove, canDrop } = setup();
  start();
  canDrop.mockReturnValue(false);
  release();
  canDrop.mockReturnValue(true);
  start();
  pointTo(document.body);
  release();
  pointTo(zone("one"));
  start();
  release(130);
  expect(onMove).toHaveBeenCalledExactlyOnceWith({ id: "a", from: "one", to: "one", beforeId: null });
});

it("clears the preview on cancellation, blur, permission loss and unmount", () => {
  const { onMove, lock, unmount } = setup();
  for (const interrupt of [
    () => fireEvent.pointerCancel(document, pointer),
    () => fireEvent.blur(window),
    () => fireEvent.keyDown(document, { key: "Escape" }),
    () => fireEvent(item("a"), new PointerEvent("lostpointercapture", pointer)),
    lock,
  ]) {
    start();
    expect(ghost()).toBeTruthy();
    interrupt();
    expect(ghost()).toBeNull();
    release();
  }
  start(item("b"));
  expect(ghost()).toBeTruthy();
  unmount();
  release();
  expect(ghost()).toBeNull();
  expect(onMove).not.toHaveBeenCalled();
});

it("applies the same immutable order for commands and drops, preserving stale moves", () => {
  const zones = { first: ["A", "B"], last: ["C"] };
  const move = { from: "first", to: "last", id: "A", beforeId: "C" };
  expect(applyDragMove(zones, move, id => id)).toEqual({ first: ["B"], last: ["A", "C"] });
  expect(applyDragMove(zones, { ...move, beforeId: "gone" }, id => id)).toBe(zones);
  expect(applyDragMove(zones, { ...move, to: "first", beforeId: null }, id => id).first).toEqual(["B", "A"]);
  expect(zones.first).toEqual(["A", "B"]);
});
