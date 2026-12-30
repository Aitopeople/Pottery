import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Spinner } from "@/components/ui/spinner";

it("keeps the status label independent of reduced animation", () => {
  render(<div data-motion="reduce"><Spinner label="Loading files" /></div>);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Loading files");
  expect(status.querySelector("svg.lucide-loader-circle")?.getAttribute("aria-hidden")).toBe("true");
  expect(status.querySelector("svg")?.classList.contains("motion-reduce:animate-none")).toBe(true);
});
