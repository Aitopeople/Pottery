import { act, renderHook } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { useBatchActions } from "@/components/ui/toolbar-batch";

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
