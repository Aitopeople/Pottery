import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { useHeaderSpace } from "@/components/ui/page-shell-space";

it("observes overflow without rewriting the title", async () => {
  const node = document.createElement("h2");
  Object.defineProperties(node,{clientWidth:{value:128},scrollWidth:{get:()=>node.textContent ? 240 : 100}});
  const {result} = renderHook(()=>useHeaderSpace());
  act(()=>result.current.ref(node));
  expect(result.current.clippedX).toBe(false);
  node.textContent="Long";
  await waitFor(()=>expect(result.current.clippedX).toBe(true));
  expect(node.textContent).toBe("Long");
});
