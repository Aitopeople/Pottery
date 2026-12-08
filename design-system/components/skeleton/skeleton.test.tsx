import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "@/components/ui/skeleton";

describe("Skeleton shape", () => {
  it("rounds a rectangle by default and a circle with shape, never both", () => {
    const { container, rerender } = render(<Skeleton className="h-control-md" />);
    const el = () => container.querySelector('[data-slot="skeleton"]') as HTMLElement;
    expect(el().className).toContain("rounded-md");
    rerender(<Skeleton shape="circle" className="size-(--spacing-control-md)" />);
    expect(el().className).toContain("rounded-max");
    expect(el().className).not.toContain("rounded-md");
  });
});
