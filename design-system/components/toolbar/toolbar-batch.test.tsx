import { act, renderHook } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { useBatchActions } from "@/components/ui/toolbar-batch";

it("ignores old confirmations and clears after leaving a selection, even on return", async () => {
  const change = vi.fn(), execute = vi.fn(async () => []);
  const initialProps = { scope: "a", ids: [1] };
  const { result, rerender, unmount } = renderHook(
    ({ scope, ids }) => useBatchActions(scope, ids, change), { initialProps });
  const saved = result.current;
  async function trySaved() {
    await act(async () => { await saved.run(execute); saved.clear(); });
    expect(execute).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
  }
  rerender({ scope: "b", ids: [1] });
  await trySaved();
  rerender(initialProps);
  await trySaved();
  const current = result.current;
  unmount();
  await current.run(execute);
  current.clear();
  expect(execute).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
});

it("invalidates a saved action on selection change but accepts equivalent renders", async () => {
  const change = vi.fn(), execute = vi.fn(async () => []);
  const { result, rerender } = renderHook((ids: number[]) => useBatchActions("a", ids, change),
    { initialProps: [1] });
  const old = result.current;
  rerender([2]);
  await act(async () => { await old.run(execute); old.clear(); });
  rerender([1]);
  await act(async () => { await old.run(execute); old.clear(); });
  expect(execute).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
  const current = result.current;
  rerender([1]);
  await act(async () => current.run(execute));
  expect(execute.mock.calls).toEqual([[[1]]]);
  expect(change.mock.calls).toEqual([[[]]]);
});

it("preserves a reselected row and blocks clear while a save is pending", async () => {
  const change = vi.fn(), job = Promise.withResolvers<number[]>();
  const { result, rerender } = renderHook((ids: number[]) => useBatchActions("a", ids, change),
    { initialProps: [1, 2] });
  act(() => { void result.current.run(() => job.promise); });
  rerender([2]);
  rerender([1, 2]);
  act(() => result.current.clear());
  expect(change).not.toHaveBeenCalled();
  await act(async () => job.resolve([]));
  expect(change.mock.calls).toEqual([[[1]]]);
});

it("uses the current listener and ignores an outstanding result after unmount", async () => {
  const old = vi.fn(), current = vi.fn(), job = Promise.withResolvers<number[]>();
  const { result, rerender, unmount } = renderHook(change => useBatchActions("a", [1], change),
    { initialProps: old });
  const saved = result.current;
  rerender(current);
  act(() => saved.clear());
  expect(current.mock.calls).toEqual([[[]]]);
  act(() => { void saved.run(() => job.promise); });
  unmount();
  await act(async () => job.resolve([]));
  expect(current).toHaveBeenCalledTimes(1);
  expect(old).not.toHaveBeenCalled();
});

it("preserves selection on rejection and allows a subsequent clear", async () => {
  const change = vi.fn();
  const { result } = renderHook(() => useBatchActions("a", [1], change));
  await act(async () => {
    await expect(result.current.run(async () => { throw new Error("cancelled"); })).rejects.toThrow("cancelled");
  });
  expect(result.current.pending).toBe(false);
  expect(change).not.toHaveBeenCalled();
  act(() => result.current.clear());
  expect(change.mock.calls).toEqual([[[]]]);
});

it("keeps a new batch pending when a previous scope finishes", async () => {
  const change = vi.fn();
  const { result, rerender } = renderHook((scope: number) => useBatchActions(scope, [1], change), { initialProps: 0 });
  const old = Promise.withResolvers<number[]>(), next = Promise.withResolvers<number[]>();
  act(() => { void result.current.run(() => old.promise); });
  rerender(1);
  expect(result.current.pending).toBe(false);
  act(() => { void result.current.run(() => next.promise); });
  await act(async () => old.resolve([]));
  expect(change).not.toHaveBeenCalled();
  expect(result.current.pending).toBe(true);
  await act(async () => next.resolve([]));
  expect(change).toHaveBeenCalledWith([]);
  expect(result.current.pending).toBe(false);
});

it("retains failed and newly selected records without replaying a batch", async () => {
  const change=vi.fn(), duplicate=vi.fn();
  const {result,rerender}=renderHook(({scope,ids})=>useBatchActions(scope,ids,change),{initialProps:{scope:"a",ids:[1,2]}});
  let done!: (x:number[])=>void;
  const job=new Promise<number[]>(resolve=>{done=resolve;});
  act(()=>{void result.current.run(()=>job); void result.current.run(duplicate);});
  rerender({scope:"a",ids:[1,2,3]});
  await act(async()=>done([2]));
  expect(duplicate).not.toHaveBeenCalled();
  expect(change.mock.calls).toEqual([[[2,3]]]);
  act(()=>{void result.current.run(async()=>[]);});
  rerender({scope:"b",ids:[1]});
  await act(async()=>{});
  expect(change).toHaveBeenCalledTimes(1);
});
