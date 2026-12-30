import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SpacingNone } from "./page-shell.stories";
import { PageShell } from "@/components/ui/page-shell";

function Nav() {
  return (
    <nav aria-label="Main">
      <a href="#orders">All orders</a>
      <a href="#returns">Returns</a>
    </nav>
  );
}

describe("PageShell", () => {
  it("allows the full-bleed story to grow with enlarged text without an inner scroll trap", () => {
    const { container } = render(<SpacingNone.render />);
    expect(container.querySelector('[data-slot="page-shell"]')?.classList.contains("min-h-dvh")).toBe(true);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.closest("section")?.className).not.toContain("overflow-y-auto");
  });

  it("keeps the caller’s heading and section order without reserving space for omitted slots", () => {
    render(
      <PageShell width="narrow" actions={false} sidebar={false} filters={false}>
        <p>Notes</p>
        <h1>Night trains</h1>
      </PageShell>,
    );
    const main = screen.getByRole("main");
    expect(main.querySelector('header, [data-slot="page-shell-filters"]')).toBeNull();
    expect(main.querySelector('[data-slot="page-shell-content"]')?.className).not.toContain("mt-");
    expect(screen.getByRole("heading", { level: 1 }).previousElementSibling?.textContent).toBe("Notes");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("leaves the page's vertical spacing to the caller when asked, and keeps it by default", () => {
    const { rerender } = render(<PageShell width="full" spacing="none" className="h-dvh"><section>Map</section></PageShell>);
    const main = screen.getByRole("main");
    const content = () => main.querySelector('[data-slot="page-shell-content"]')!.className;
    expect(main.className).not.toMatch(/\bp[tb]-/);
    expect(content()).not.toMatch(/\bgap-|py-0!|\bmt-/);
    expect(content()).toContain("flex-1");
    rerender(<PageShell width="full" gutter={{ lg: "xl" }}><section>Map</section></PageShell>);
    expect(content()).not.toContain("--ptry-gutter");
    expect(content()).toContain("lg:px-xl");
    rerender(<PageShell width="full" className="h-dvh"><section>Map</section></PageShell>);
    expect(main.className).toContain("pb-(--layout-content-bottom)");
    expect(content()).toContain("gap-(--layout-section-gap)");
  });

  it("renders the title as the page's one h1, with the description, actions and filters", () => {
    render(
      <PageShell title="Orders" description="23 orders today" actions={<button type="button">New order</button>} filters={<input aria-label="Search" />}>
        <section>Body</section>
      </PageShell>,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Orders" })).toBeTruthy();
    expect(screen.getByText("23 orders today")).toBeTruthy();
    expect(document.querySelector('[data-slot="page-shell-filters"]')?.contains(screen.getByLabelText("Search"))).toBe(true);
  });

  it("puts the header and the content in one column of container.sm at width narrow", () => {
    render(
      <PageShell title="Sign in" width="narrow">
        <section>Form</section>
      </PageShell>,
    );
    const main = screen.getByRole("main");
    expect(main.className).toContain("max-w-(--container-sm)");
    expect(main.className).toContain("mx-auto");
    expect(main.contains(screen.getByRole("heading", { level: 1, name: "Sign in" }))).toBe(true);
    expect(main.contains(screen.getByText("Form"))).toBe(true);
    // No logo slot, no menu button: a narrow page is the heading and its form.
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each(["md", "lg"] as const)("centres the header, filters and content at width %s", (width) => {
    render(<PageShell width={width} title="Tasks" filters={<button>Filter</button>}>Results</PageShell>);
    const main = screen.getByRole("main");
    expect(main.classList.contains(`max-w-(--container-${width})`)).toBe(true);
    expect(main.classList.contains("mx-auto")).toBe(true);
    expect(main.contains(screen.getByRole("button", { name: "Filter" }))).toBe(true);
    expect(main.contains(screen.getByText("Results"))).toBe(true);
  });

  it("has no menu button without a sidebar", () => {
    render(<PageShell title="Orders" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("PageShell keyboard", () => {
  it("keeps narrow navigation and filters usable without the built-in title", async () => {
    const user = userEvent.setup();
    render(<PageShell width="narrow" sidebar={<Nav />} filters={<button>Year</button>}><h1>Archive</h1></PageShell>);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const menu = screen.getByRole("button", { name: "Open navigation" });
    menu.focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog", { name: "Navigation" });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(menu));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Year" }));
  });

  it("opens the narrow navigation with Enter, keeps focus inside, and closes with Escape back to the menu button", async () => {
    const user = userEvent.setup();
    render(<PageShell title="Orders" sidebar={<Nav />} labels={{ menu: "메뉴 열기", navigation: "메뉴", close: "메뉴 닫기" }} />);
    const menu = screen.getByRole("button", { name: "메뉴 열기" });
    // jsdom has no CSS, so the lg-only sidebar column (hidden below lg) is still in the Tab order before it.
    for (let i = 0; i < 4 && document.activeElement !== menu; i++) await user.tab();
    expect(document.activeElement).toBe(menu);
    await user.keyboard("{Enter}");
    const panel = await screen.findByRole("dialog", { name: "메뉴" });
    await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
    await user.tab();
    expect(panel.contains(document.activeElement)).toBe(true);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(menu);
  });

  it("closes the narrow navigation when a link in it is followed, or with its close button", async () => {
    const user = userEvent.setup();
    render(<PageShell title="Orders" sidebar={<Nav />} />);
    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const panel = await screen.findByRole("dialog", { name: "Navigation" });
    const link = [...panel.querySelectorAll("a")].find((a) => a.textContent === "Returns")!;
    link.focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    await screen.findByRole("dialog", { name: "Navigation" });
    screen.getByRole("button", { name: "Close navigation" }).focus();
    await user.keyboard(" ");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

it("shares fluid edges and keeps section spacing in the body", () => {
  const { container } = render(<PageShell title="Title" filters="Date" gutter="4vw" sectionGap="fluid-section">Body</PageShell>);
  for (const slot of ["header", "filters", "content"]) {
    const el = container.querySelector<HTMLElement>('[data-slot="page-shell-' + slot + '"]')!;
    expect(el.style.getPropertyValue("--ptry-fluid-px")).toBe("4vw");
    expect(el.classList.contains("gap-section")).toBe(slot === "content");
  }
});

it("hands focus to the visible current destination on widening", async () => {
  const user = userEvent.setup();
  const { container } = render(<PageShell sidebar={<nav><a href="#one">One</a><a href="#two" aria-current="page">Two</a></nav>} />);
  const wide = container.querySelector<HTMLElement>('[data-slot="page-shell-sidebar"]')!;
  const current = wide.querySelector<HTMLElement>("[aria-current]")!;
  const original = globalThis.ResizeObserver;
  let notify = () => {};
  class Resize extends original {
    constructor(fn: ResizeObserverCallback) {
      super(fn);
      const observe = this.observe.bind(this);
      this.observe = el => {
        if (el === wide) notify = () => fn([], this);
        else observe(el);
      };
    }
  }
  vi.stubGlobal("ResizeObserver", Resize);
  try {
    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const panel = await screen.findByRole("dialog");
    await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
    for (const el of [wide, current]) vi.spyOn(el, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    notify();
    await waitFor(() => expect(document.activeElement).toBe(current));
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});
