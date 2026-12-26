import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RouteTransition, routeTransition } from "./route-transition";

// lib.dom says every document has startViewTransition; the tests add and remove it.
type Doc = { startViewTransition?: unknown };

afterEach(() => {
  delete (document as unknown as Doc).startViewTransition;
  document.documentElement.removeAttribute("data-pottery-route-transition");
  document.getElementById("pottery-route-transition")?.remove();
});

function App(props: { focus?: string }) {
  const [page, setPage] = React.useState("one");
  return (
    <>
      <button type="button" onClick={() => React.startTransition(() => setPage(page === "one" ? "two" : "one"))}>
        Go
      </button>
      <RouteTransition routeKey={page} focus={props.focus}>
        <h1>Page {page}</h1>
        <p id="lead">Lead of {page}</p>
      </RouteTransition>
    </>
  );
}

describe("RouteTransition", () => {
  it("renders the page in a frame keyed by the route, with the transition's CSS", () => {
    render(<App />);
    const frame = document.querySelector<HTMLElement>('[data-slot="route-transition"]')!;
    expect(frame.dataset.route).toBe("one");
    expect(screen.getByRole("heading", { name: "Page one" })).toBeTruthy();
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).toContain("::view-transition-new(.pottery-route-in)");
    expect(css).toContain("var(--motion-offset-enter)");
  });

  it("server HTML is the page as it is", () => {
    const html = renderToString(
      <RouteTransition routeKey="one">
        <h1>Page one</h1>
      </RouteTransition>,
    );
    expect(html).toContain("<h1>Page one</h1>");
  });

  it("does not take focus on the first render", () => {
    render(<App />);
    expect(document.activeElement).toBe(document.body);
  });

  it("moves focus to the new page's heading, without scrolling, when the route changes", async () => {
    const user = userEvent.setup();
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Go" }));
    const heading = screen.getByRole("heading", { name: "Page two" });
    expect(document.activeElement).toBe(heading);
    expect(heading.getAttribute("tabindex")).toBe("-1");
    // Marked so the CSS hides the ring on a heading that is not a control.
    expect(heading.hasAttribute("data-route-focus")).toBe(true);
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    focus.mockRestore();
  });

  it("does the same from the keyboard", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Page two" }));
  });

  it("takes another focus target, and falls back to the page frame when there is none", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App focus="#lead" />);
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(document.activeElement?.id).toBe("lead");
    unmount();
    render(<App focus="h2" />);
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(document.activeElement).toBe(document.querySelector('[data-slot="route-transition"]'));
  });
});

function Plain() {
  const [page, setPage] = React.useState("one");
  return (
    <>
      <button type="button" onClick={() => void routeTransition(() => setPage("two"))}>
        Go
      </button>
      <main>
        <h1>Page {page}</h1>
      </main>
    </>
  );
}

describe("routeTransition (React before 19.3)", () => {
  it("without View Transitions: updates at once and moves focus to main h1", async () => {
    const user = userEvent.setup();
    render(<Plain />);
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Page two" }));
  });

  it("with View Transitions: commits inside the transition, scopes the CSS to it, and focuses once the DOM changed", async () => {
    let resolveFinished!: () => void;
    const calls: unknown[] = [];
    (document as unknown as Doc).startViewTransition = (arg: { update: () => void; types: string[] }) => {
      calls.push(arg);
      // The attribute that scopes the whole-page CSS is set before the snapshot.
      expect(document.documentElement.hasAttribute("data-pottery-route-transition")).toBe(true);
      arg.update();
      return { updateCallbackDone: Promise.resolve(), finished: new Promise<void>((r) => (resolveFinished = r)) };
    };
    render(<Plain />);
    let done!: Promise<void>;
    act(() => {
      done = routeTransition(() => undefined, { types: ["nav-forward"] });
    });
    expect(calls).toEqual([expect.objectContaining({ types: ["nav-forward"] })]);
    // Added once: by React's hoisted <style> when a RouteTransition rendered before, else by the helper.
    const style = document.querySelector('style[data-href="pottery-route-transition"], style#pottery-route-transition');
    expect(style?.textContent).toContain("::view-transition-old(root)");
    await Promise.resolve();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Page one" }));
    resolveFinished();
    await done;
    expect(document.documentElement.hasAttribute("data-pottery-route-transition")).toBe(false);
  });

  it("an interrupted transition cannot steal the newer focus or remove its active marker", async () => {
    const finish: (() => void)[] = [];
    (document as unknown as Doc).startViewTransition = ({ update }: { update(): void }) => {
      update();
      const finished = new Promise<void>(resolve => finish.push(resolve));
      return { finished, updateCallbackDone: finished };
    };
    const stale = vi.fn(() => null);
    const latest = vi.fn(() => null);
    const first = routeTransition(() => {}, { focus: stale });
    const second = routeTransition(() => {}, { focus: latest });
    finish[0]!();
    await first;
    expect(stale).not.toHaveBeenCalled();
    expect(document.documentElement.hasAttribute("data-pottery-route-transition")).toBe(true);
    finish[1]!();
    await second;
    expect(latest).toHaveBeenCalledOnce();
    expect(document.documentElement.hasAttribute("data-pottery-route-transition")).toBe(false);
  });

  it("falls back to the callback form, and resolves when a transition is skipped", async () => {
    const update = vi.fn();
    (document as unknown as Doc).startViewTransition = (arg: unknown) => {
      if (typeof arg !== "function") throw new TypeError("callback only");
      arg();
      return { updateCallbackDone: Promise.resolve(), finished: Promise.reject(new DOMException("Skipped", "AbortError")) };
    };
    await expect(routeTransition(update)).resolves.toBeUndefined();
    expect(update).toHaveBeenCalledOnce();
    expect(document.documentElement.hasAttribute("data-pottery-route-transition")).toBe(false);
  });
});
