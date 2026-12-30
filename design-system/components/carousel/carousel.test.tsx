import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Carousel, CarouselItem } from "@/components/ui/carousel";

// Embla measures slides with layout APIs jsdom lacks, so it never reports a slide to scroll to.
// A stand-in API lets the test drive the controls the way Embla would in a browser.
const embla = vi.hoisted(() => {
  const handlers: Record<string, (() => void)[]> = {};
  const api = {
    options: undefined as unknown,
    prev: false,
    next: true,
    inView: [0] as number[],
    rootNode: () => document.querySelector<HTMLElement>('[data-slot="carousel"]')!,
    selectedScrollSnap: () => 0,
    scrollSnapList: () => [0, 1],
    scrollTo: vi.fn(),
    nodes: [] as HTMLElement[],
    slidesInView: () => api.inView,
    slideNodes: () => api.nodes,
    canScrollPrev: () => api.prev,
    canScrollNext: () => api.next,
    scrollPrev: (() => {}) as (jump?: boolean) => void,
    scrollNext: (() => {}) as (jump?: boolean) => void,
    on(event: string, fn: () => void) {
      (handlers[event] ??= []).push(fn);
      return api;
    },
    off(event: string, fn: () => void) {
      handlers[event] = (handlers[event] ?? []).filter((f) => f !== fn);
      return api;
    },
    emit(event: string) {
      for (const fn of handlers[event] ?? []) fn();
    },
  };
  return api;
});
vi.mock("embla-carousel-react", () => ({ default: (options: unknown) => ((embla.options = options), [() => {}, embla]) }));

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
    embla.inView = [0];
    embla.nodes = [];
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
    const { rerender } = render(<Notices />);
    expect(embla.options).toMatchObject({ loop: false });
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(button("Next slide"));

    embla.prev = true;
    embla.next = false;
    act(() => embla.emit("select"));

    expect(document.activeElement).toBe(button("Next slide"));
    expect(button("Next slide").getAttribute("aria-disabled")).toBe("true");
    expect(button("Previous slide").getAttribute("aria-disabled")).not.toBe("true");
    await user.keyboard("{Enter}");
    expect(embla.scrollNext).not.toHaveBeenCalled();
    await user.tab({ shift: true });
    await user.keyboard("{Enter}");
    expect(embla.scrollPrev).toHaveBeenCalledTimes(1);

    embla.next = true;
    rerender(<Carousel aria-label="Notices" loop>
      <CarouselItem>First</CarouselItem><CarouselItem>Last</CarouselItem>
    </Carousel>);
    expect(embla.options).toMatchObject({ loop: true });
    button("Next slide").focus();
    await user.keyboard("{Enter}");
    expect(embla.scrollNext).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(button("Next slide"));
  });

  it("makes slides out of view inert, so Tab skips their links", async () => {
    const user = userEvent.setup();
    render(
      <Carousel aria-label="Notices">
        <CarouselItem aria-label="1 of 2">
          <a href="#holiday">Holiday shipping</a>
        </CarouselItem>
        <CarouselItem aria-label="2 of 2">
          <a href="#courier">New courier</a>
        </CarouselItem>
      </Carousel>,
    );
    const slides = screen.getAllByRole("group");
    embla.nodes = slides;
    act(() => embla.emit("slidesInView"));
    expect(slides.map((s) => s.hasAttribute("inert"))).toEqual([false, true]);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Holiday shipping" }));

    embla.inView = [1];
    act(() => embla.emit("select"));
    expect(slides.map((s) => s.hasAttribute("inert"))).toEqual([true, false]);

    // Before Embla has measured anything, no slide is made inert.
    embla.inView = [];
    act(() => embla.emit("reInit"));
    expect(slides.map((s) => s.hasAttribute("inert"))).toEqual([false, false]);
  });


  it("draws the arrows as hidden inline SVG", () => {
    render(<Notices />);
    for (const name of ["Previous slide", "Next slide"]) {
      expect(button(name).textContent).toBe("");
      expect(button(name).querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    }
  });
});

describe("Carousel direction and motion", () => {
  beforeEach(() => {
    embla.next = true;
    embla.scrollNext = vi.fn();
  });

  it("tells Embla the reading direction", () => {
    render(<div dir="rtl"><Notices /></div>);
    expect(embla.options).toMatchObject({ direction: "rtl" });
  });

  it("slides by default and jumps under reduced motion", async () => {
    const user = userEvent.setup();
    render(<div data-testid="scope"><Notices /></div>);
    expect(embla.options).toMatchObject({ direction: "ltr" });
    await user.click(button("Next slide"));
    expect(embla.scrollNext).toHaveBeenLastCalledWith(false);
    screen.getByTestId("scope").dataset.motion = "reduce";
    await user.click(button("Next slide"));
    expect(embla.scrollNext).toHaveBeenLastCalledWith(true);
  });
});

it("lets callers replace controls and navigate by snap index", async () => {
  const change = vi.fn();
  render(<Carousel options={{ align: "center" }} onIndexChange={change}
    renderControls={({ goTo, count }) => <button onClick={() => goTo(1)}>Last of {count}</button>}>
    <CarouselItem>A</CarouselItem><CarouselItem>B</CarouselItem>
  </Carousel>);
  expect(embla.options).toMatchObject({ align: "center" });
  expect(change).toHaveBeenCalledWith(0);
  await userEvent.click(button("Last of 2"));
  expect(embla.scrollTo).toHaveBeenCalledWith(1, expect.any(Boolean));
});
