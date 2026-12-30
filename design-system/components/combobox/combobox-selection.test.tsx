import { it, expect } from "vitest";
import { selectionScope } from "@/components/ui/combobox-selection";

it("preserves disabled and off-page selections", async () => {
  const scope = selectionScope(["elsewhere", "a", "b"], [{value:"a"}, {value:"b",disabled:true}, {value:"c"}]);
  expect(scope.mixed).toBe(true);
  expect(scope.set(false)).toEqual(["elsewhere","b"]);
  expect(scope.set(true)).toEqual(["elsewhere","a","b","c"]);
});
