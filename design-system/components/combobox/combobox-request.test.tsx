import { it, expect } from "vitest";
import { latestOptions } from "@/components/ui/combobox-request";

it("publishes only the latest search result", async () => {
  const seen: string[] = [];
  const source = latestOptions(async q => q, q => seen.push(q), () => seen.push("error"));
  await Promise.all([source.search("a"),source.search("b")]);
  const pending = source.search("c");
  source.cancel();
  await pending;
  expect(seen).toEqual(["b"]);
});
