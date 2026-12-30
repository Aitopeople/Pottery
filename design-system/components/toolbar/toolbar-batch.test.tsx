import { act, renderHook } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { useBatchActions } from "@/components/ui/toolbar-batch";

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
