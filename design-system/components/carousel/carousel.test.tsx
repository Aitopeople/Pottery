import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Carousel, CarouselItem } from "@/components/ui/carousel";

// Embla measures slides with layout APIs jsdom lacks, so it never reports a slide to scroll to.
// A stand-in API lets the test drive the controls the way Embla would in a browser.
const embla = vi.hoisted(() => {
  const handlers: Record<string, (() => void)[]> = {};
  const api = {
    prev: false,
    next: true,
    canScrollPrev: () => api.prev,
    canScrollNext: () => api.next,
    scrollPrev: (() => {}) as () => void,
    scrollNext: (() => {}) as () => void,
    on(event: string, fn: () => void) {
      (handlers[event] ??= []).push(fn);
      return api;
    },
    emit(event: string) {
      for (const fn of handlers[event] ?? []) fn();
    },
  };
  return api;
});
vi.mock("embla-carousel-react", () => ({ default: () => [() => {}, embla] }));

function Notices() {
  return (
    <Carousel aria-label="Notices">
      <CarouselItem aria-label="1 of 2">Holiday shipping</CarouselItem>
      <CarouselItem aria-label="2 of 2">New courier</CarouselItem>
    </Carousel>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

describe("Carousel keyboard", () => {
  beforeEach(() => {
    embla.prev = false;
    embla.next = true;
    embla.scrollPrev = vi.fn();
    embla.scrollNext = vi.fn();
  });

  it("reaches both controls with Tab and scrolls with Enter and Space", async () => {
    const user = userEvent.setup();
    render(<Notices />);
    expect(screen.getByRole("region", { name: "Notices" }).getAttribute("aria-roledescription")).toBe("carousel");

    // At the first slide the previous button is disabled but stays focusable.
    await user.tab();
    expect(document.activeElement).toBe(button("Previous slide"));
    expect(button("Previous slide").getAttribute("aria-disabled")).toBe("true");
    await user.keyboard("{Enter}");
    expect(embla.scrollPrev).not.toHaveBeenCalled();

    await user.tab();
    expect(document.activeElement).toBe(button("Next slide"));
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(embla.scrollNext).toHaveBeenCalledTimes(2);
  });

  it("keeps focus on the next button when the last slide disables it", async () => {
    const user = userEvent.setup();
    render(<Notices />);
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(button("Next slide"));

    embla.prev = true;
    embla.next = false;
    act(() => embla.emit("select"));

    expect(document.activeElement).toBe(button("Next slide"));
    expect(button("Next slide").getAttribute("aria-disabled")).toBe("true");
    expect(button("Previous slide").getAttribute("aria-disabled")).not.toBe("true");
    await user.tab({ shift: true });
    await user.keyboard("{Enter}");
    expect(embla.scrollPrev).toHaveBeenCalledTimes(1);
  });
});
