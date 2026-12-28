import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "@/components/ui/skeleton";

describe("Skeleton shape", () => {
  it("reserves exactly one line of a text role and does not leak the prop", () => {
    const { container, rerender } = render(<Skeleton line="numeric" className="w-1/2" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.className.split(" ")).toEqual(expect.arrayContaining(["h-[1lh]", "text-numeric", "w-1/2"]));
    expect(el.hasAttribute("line")).toBe(false);
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.tabIndex).toBeLessThan(0);
    expect(el.querySelector("[tabindex], button, input, a[href]")).toBeNull();
    rerender(<Skeleton className="h-control-md" />);
    expect(el.className).not.toContain("h-[1lh]");
    expect(el.className).not.toContain("text-numeric");
  });

  it("rounds a rectangle by default and a circle with shape, never both", () => {
    const { container, rerender } = render(<Skeleton className="h-control-md" />);
    const el = () => container.querySelector('[data-slot="skeleton"]') as HTMLElement;
    expect(el().className).toContain("rounded-md");
    rerender(<Skeleton shape="circle" className="size-(--spacing-control-md)" />);
    expect(el().className).toContain("rounded-max");
    expect(el().className).not.toContain("rounded-md");
  });
});
