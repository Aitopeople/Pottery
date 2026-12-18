import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { MotionHighlight, MotionHighlightIndicator } from "./motion-highlight";

afterEach(() => {
  delete document.documentElement.dataset.motion;
});

const ITEMS = ["day", "week", "month"];

/** Which item the highlight is on: the button whose anchor holds the indicator. */
const highlighted = () =>
  [...document.querySelectorAll('[data-slot="motion-highlight-indicator"]')].map((el) => el.closest("button,a")?.textContent ?? null);

function Picker(props: { follow?: "value" | "pointer"; initial?: string | null }) {
  const [value, setValue] = React.useState<string | null>(props.initial === undefined ? "week" : props.initial);
  return (
    <MotionHighlight value={value} follow={props.follow}>
      <div role="group" aria-label="Period">
        {ITEMS.map((v) => (
          <button key={v} type="button" aria-pressed={v === value} className="relative isolate" onClick={() => setValue(v)}>
            <MotionHighlightIndicator value={v} />
            {v}
          </button>
        ))}
      </div>
      <button type="button">outside</button>
    </MotionHighlight>
  );
}

function hover(el: Element, pointerType = "mouse") {
  // React builds pointerover from the native event; jsdom's PointerEvent lacks pointerType, so set it.
  const event = new MouseEvent("pointerover", { bubbles: true });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(el, event);
}

describe("MotionHighlight", () => {
  it("draws one highlight, on the selected item, hidden from assistive technology", () => {
    render(<Picker />);
    expect(highlighted()).toEqual(["week"]);
    const anchors = document.querySelectorAll('[data-slot="motion-highlight-anchor"]');
    expect(anchors).toHaveLength(3);
    for (const a of anchors) expect(a.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByRole("button", { name: "week" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("server HTML has the highlight on the selected item", () => {
    const html = renderToString(<Picker />);
    expect(html.match(/data-slot="motion-highlight-indicator"/g)).toHaveLength(1);
  });

  it("moves to the item that is clicked", async () => {
    const user = userEvent.setup();
    render(<Picker />);
    await user.click(screen.getByRole("button", { name: "month" }));
    expect(highlighted()).toEqual(["month"]);
  });

  it("moves the same way from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Picker />);
    await user.tab();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(highlighted()).toEqual(["month"]);
  });

  it("draws nothing when no item is selected", () => {
    render(<Picker initial={null} />);
    expect(highlighted()).toEqual([]);
  });

  it("follow=pointer: follows a mouse over the items, stays over a gap, and goes back to the value when it leaves", () => {
    render(<Picker follow="pointer" />);
    hover(screen.getByRole("button", { name: "day" }));
    expect(highlighted()).toEqual(["day"]);
    hover(screen.getByRole("group"));
    expect(highlighted()).toEqual(["day"]);
    fireEvent.pointerOut(screen.getByRole("button", { name: "day" }), { relatedTarget: document.body });
    expect(highlighted()).toEqual(["week"]);
  });

  it("prioritises keyboard focus when a stationary pointer is still over a different item", async () => {
    const user = userEvent.setup();
    render(<Picker follow="pointer" />);
    hover(screen.getByRole("button", { name: "month" }));
    await user.tab();
    expect(highlighted()).toEqual(["day"]);
  });

  it("follow=pointer: ignores touch, so a tap only selects", () => {
    render(<Picker follow="pointer" />);
    hover(screen.getByRole("button", { name: "day" }), "touch");
    expect(highlighted()).toEqual(["week"]);
  });

  it("follow=pointer: follows keyboard focus between the items and goes back when focus leaves", async () => {
    const user = userEvent.setup();
    render(<Picker follow="pointer" />);
    await user.tab();
    expect(highlighted()).toEqual(["day"]);
    await user.tab();
    expect(highlighted()).toEqual(["week"]);
    await user.tab();
    expect(highlighted()).toEqual(["month"]);
    await user.tab();
    expect(document.activeElement?.textContent).toBe("outside");
    expect(highlighted()).toEqual(["week"]);
  });

  it("under reduced motion the highlight still moves, at once", async () => {
    document.documentElement.dataset.motion = "reduce";
    const user = userEvent.setup();
    render(<Picker />);
    await user.click(screen.getByRole("button", { name: "day" }));
    expect(highlighted()).toEqual(["day"]);
  });

  it("an indicator outside a MotionHighlight says so", () => {
    const spy = console.error;
    console.error = () => {};
    try {
      expect(() => act(() => render(<MotionHighlightIndicator value="x" />))).toThrow(/inside a MotionHighlight/);
    } finally {
      console.error = spy;
    }
  });
});
