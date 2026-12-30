import { useChartNavigation } from "@/components/ui/chart-navigation";
import userEvent from "@testing-library/user-event";
import { createChartMotion } from "@/components/ui/chart-motion";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useChartCursor } from "@/components/ui/chart-cursor";
import { ChartContainer } from "@/components/ui/chart";

it("resumes the same cursor after switching size owners and reordering rows", () => {
  function View({ native, keys }: { native: boolean; keys: string[] }) {
    const cursor = useChartCursor(keys);
    return <>
      <ChartContainer responsive={native ? false : { width: 360, height: 180 }}><svg /></ChartContainer>
      {cursor.input && <input {...cursor.input} aria-label="Cursor" aria-valuetext={cursor.current} />}
    </>;
  }
  const { rerender } = render(<View native={false} keys={["a", "b", "c"]} />);
  const input = screen.getByRole("slider");
  input.focus();
  fireEvent.change(input, { target: { value: "1" } });
  rerender(<View native keys={["b", "c", "a"]} />);
  expect(document.activeElement).toBe(input);
  expect(input.getAttribute("aria-valuetext")).toBe("b");
  expect((input as HTMLInputElement).value).toBe("0");
  rerender(<View native keys={["a"]} />);
  expect(screen.queryByRole("slider")).toBeNull();
  rerender(<View native keys={["a", "b"]} />);
  expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("b");
});

it("composes controlled cursor movement without overruling the caller", () => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useChartCursor(["a", "b", "c"], { current: "a", onChange }));
  act(() => { result.current.move(1); result.current.move(1); });
  expect(onChange.mock.calls).toEqual([["b"], ["c"]]);
  expect(result.current.current).toBe("a");
});

it("reports one outcome per animation and ignores late callbacks", () => {
  const events = vi.fn();
  const controller = createChartMotion(events);
  const pending: Array<(time: number) => void> = [];
  const clock = { setTimeout: (fn: (time: number) => void) => { pending.push(fn); return vi.fn(); } };
  const handle = { getAnimationId: () => "bars", getState: () => "active", getProgress: () => 1,
    tick: () => 0, getInterpolated: () => 50, complete: vi.fn() };
  const paint = vi.fn();
  const cancel = controller(clock, handle, paint);
  const stop = controller(clock, handle, paint);
  cancel(); cancel();
  pending[0](40);
  expect(paint).not.toHaveBeenCalled();
  pending[1](60);
  stop();
  expect(paint).toHaveBeenCalledExactlyOnceWith(50);
  expect(handle.complete).toHaveBeenCalledTimes(1);
  expect(events.mock.calls.map(([e]) => [e.run, e.phase])).toEqual([
    [1, "scheduled"], [2, "scheduled"], [1, "cancelled"], [2, "finished"],
  ]);
  const fail = controller(clock, handle, () => { throw Error("render"); });
  expect(() => pending[2](80)).toThrow("render");
  fail();
  expect(events.mock.calls.slice(-2).map(([e]) => e.phase)).toEqual(["scheduled", "failed"]);
});

it("moves focus by key without activating or trapping the keyboard", async () => {
  const user = userEvent.setup();
  const activate = vi.fn();
  const back = vi.fn();
  function Controls({ keys }: { keys: string[] }) {
    const nav = useChartNavigation(keys, { onBack: back });
    return <>{keys.map(key => <button key={key} {...nav.item(key)} onClick={() => activate(key)}>Same</button>)}
      <button>Next</button></>;
  }
  const { rerender } = render(<Controls keys={["x", "y", "z"]} />);
  const [x, y, z] = screen.getAllByText("Same");
  await user.tab();
  expect(document.activeElement).toBe(x);
  await user.keyboard("{End}");
  expect(document.activeElement).toBe(z);
  await user.keyboard("{Home}{ArrowDown}");
  expect(document.activeElement).toBe(y);
  expect(activate).not.toHaveBeenCalled();
  rerender(<Controls keys={["y", "x", "z"]} />);
  await user.keyboard("{Enter}{Escape}");
  expect(activate).toHaveBeenCalledExactlyOnceWith("y");
  expect(back).toHaveBeenCalledTimes(1);
  await user.tab();
  expect(document.activeElement).toBe(screen.getByText("Next"));
});
