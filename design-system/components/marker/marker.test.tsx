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
        같은 물류센터에서 나왔다
        <Marker index={1} href="#source-1" title="물류센터 출고 기록" onClick={onClick} />. 다음 날 출고한다
        <Marker index={2} href="#source-2" title="물류센터 공지" />.
      </p>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "출처 1: 물류센터 출고 기록" }));
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "출처 2: 물류센터 공지" }));
  });

  it("lets aria-label override the built-in name", () => {
    render(<Marker index={3} href="#source-3" title="Shipping log" aria-label="Source 3: Shipping log" />);
    expect(screen.getByRole("link", { name: "Source 3: Shipping log" }).getAttribute("href")).toBe("#source-3");
  });
});
