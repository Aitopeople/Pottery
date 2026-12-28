import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Avatar } from "@/components/ui/avatar";

describe("Avatar name", () => {
  it("is read as the full name, not the initials", () => {
    // A completed image with no natural width simulates a failed request.
    vi.stubGlobal("Image", class { complete = true; naturalWidth = 0; });
    try {
      render(<Avatar name="Olivia Park" src="/missing.jpg" />);
    } finally {
      vi.unstubAllGlobals();
    }
    const avatar = screen.getByRole("img", { name: "Olivia Park" });
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(avatar.textContent).toBe("O");
    expect(screen.queryByText("O")?.getAttribute("aria-hidden")).toBe("true");
  });

  it.each([["👩🏾‍💻 Team", "👩🏾‍💻"], ["김하늘".normalize("NFD"), "김하"], ["équipe", "É"]])("keeps a complete initial for %s", (name, letters) => {
    render(<Avatar name={name} />);
    expect(screen.getByRole("img", { name }).textContent).toBe(letters);
  });

  it("is hidden from screen readers when decorative", () => {
    const { container } = render(<Avatar name="김하늘" decorative />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector('[data-slot="avatar"]')?.getAttribute("aria-hidden")).toBe("true");
  });
});
