import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Marker } from "@/components/ui/marker";

describe("Marker keyboard", () => {
  it("takes focus with Tab in reading order and follows the link with Enter", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <p>
        They came from the same fulfillment center
        <Marker index={1} href="#source-1" title="Outbound log" onClick={onClick} />. It ships the next day
        <Marker index={2} href="#source-2" title="Center notice" />.
      </p>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Source 1: Outbound log" }));
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Source 2: Center notice" }));
  });

  it("lets aria-label override the built-in name", () => {
    render(<Marker index={3} href="#source-3" title="배송 기록" aria-label="출처 3: 배송 기록" />);
    const link = screen.getByRole("link", { name: "출처 3: 배송 기록" });
    expect(link.getAttribute("href")).toBe("#source-3");
    expect(link.classList.contains("min-h-(--spacing-lg)")).toBe(true);
    expect(link.classList.contains("min-w-(--spacing-lg)")).toBe(true);
  });


  it("focuses the link on mount with autoFocus, though React only auto-focuses form controls", () => {
    render(<Marker index={2} href="#source-2" autoFocus />);
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Source 2" }));
  });
});
