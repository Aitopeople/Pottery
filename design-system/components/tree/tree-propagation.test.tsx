import { it, expect } from "vitest";
import { branchSelection } from "@/components/ui/tree-propagation";

it("preserves unrelated choices and skips disabled nodes", async () => {
  const nodes = [{id:"a",children:[{id:"b"},{id:"c",disabled:true}]}];
  expect(branchSelection(nodes,["x"],"a",true,{descendants:true})).toEqual(["x","a","b"]);
  expect(branchSelection(nodes,[],"b",true,{parents:true})).toEqual(["b","a"]);
});
