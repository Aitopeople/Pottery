import { expect, it } from "vitest";
import { chartFlow } from "@/components/ui/chart-flow";
import { chartHierarchy } from "@/components/ui/chart-hierarchy";

it("indexes stable keys and rejects invalid or cyclic flows", () => {
  const nodes = ["b", "c", "a"].map(id => ({ id, name: id }));
  const link = { source: "a", target: "b", value: 5, label: "visits" };
  expect(chartFlow(nodes, [link]).links).toEqual([{ ...link, source: 2, target: 0 }]);
  expect(() => chartFlow([...nodes, nodes[0]], [])).toThrow(/Duplicate/);
  for (const change of [{ value: -1 }, { value: Infinity }, { target: "d" }, { source: "b" }]) {
    expect(() => chartFlow(nodes, [{ ...link, ...change }])).toThrow();
  }
  expect(() => chartFlow(nodes, [link, { ...link, source: "b", target: "a" }])).toThrow(/Cyclic/);
});

it("totals descendants and rejects invalid or cyclic branches", () => {
  const leaf = { name: "a", value: 4 };
  const group = { name: "b", value: 100, children: [leaf, { name: "c", value: 0 }] };
  const tree = chartHierarchy({ name: "all", children: [group, leaf] });
  expect(tree.value).toBe(8);
  expect(tree.children?.[0].value).toBe(4);
  expect(group.value).toBe(100);
  for (const value of [NaN, -1, undefined]) expect(() => chartHierarchy({ name: "a", value })).toThrow();
  group.children.push(group);
  expect(() => chartHierarchy(group)).toThrow(/Cyclic/);
});
