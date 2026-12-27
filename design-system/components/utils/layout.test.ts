import { expect, it } from "vitest";
import { layoutClass } from "@/lib/layout";

it("keeps semantic space, width limits and horizontal text position independent", () => {
  expect(layoutClass("px", "inset")).toBe("px-(--layout-inset)");
  expect(layoutClass("width", "fit")).toBe("w-fit");
  expect(layoutClass("limit", "md")).toBe("max-w-(--container-md)");
  expect(layoutClass("text", { base: "center", lg: "end" })).toBe("text-center lg:text-end");
  expect(layoutClass("justify", { md: "evenly" }, "container")).toBe("@min-[42rem]:justify-evenly");
});
