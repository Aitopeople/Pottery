import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScrollReveal } from "./scroll-reveal";

const css = () => document.head.querySelector('style[data-href="pottery-scroll-reveal"], style[href="pottery-scroll-reveal"]')?.textContent ?? document.querySelector("style")?.textContent ?? "";

describe("ScrollReveal", () => {
  it("renders its content visible: no hidden state in the element's own style", () => {
    render(
      <ScrollReveal as="section" aria-label="Features">
        <p>Tokens first</p>
      </ScrollReveal>,
    );
    const region = screen.getByRole("region", { name: "Features" });
    expect(region.tagName).toBe("SECTION");
    expect(region.dataset.slot).toBe("scroll-reveal");
    expect(region.getAttribute("style")).toBeNull();
    expect(screen.getByText("Tokens first")).toBeTruthy();
  });

  it("server HTML is the final state: the content is there and nothing hides it", () => {
    const html = renderToString(<ScrollReveal>Visible on the server</ScrollReveal>);
    expect(html).toContain("Visible on the server");
    expect(html).not.toMatch(/opacity:\s*0|visibility:\s*hidden/);
  });

  it("hides only in the keyframe's from, with the reveal tokens, so reduced motion makes it a no-op", () => {
    render(<ScrollReveal>x</ScrollReveal>);
    const text = css();
    expect(text).toMatch(/@keyframes pottery-scroll-reveal \{ from \{ opacity: var\(--motion-reveal-opacity\); translate: 0 var\(--motion-offset-reveal\); \} \}/);
    // No reduced-motion query of its own: the tokens carry it (pottery-motion M6).
    expect(text).not.toContain("prefers-reduced-motion");
  });

  it("sits behind @supports, puts the shorthand (with Firefox's 1ms) before the timeline, and ends inside entry 100%", () => {
    render(<ScrollReveal>x</ScrollReveal>);
    const text = css();
    expect(text).toContain("@supports (animation-timeline: view())");
    const shorthand = text.indexOf("animation: pottery-scroll-reveal 1ms linear both");
    const timeline = text.indexOf("animation-timeline: view();");
    expect(shorthand).toBeGreaterThan(-1);
    expect(timeline).toBeGreaterThan(shorthand);
    const ranges = [...text.matchAll(/animation-range: ([^;]+);/g)].map((m) => m[1]);
    expect(ranges).toEqual(["entry 0% entry 100%", "entry 0% entry min(100%, 40svh)"]);
    expect(text).toMatch(/@media print \{ \[data-slot="scroll-reveal"\] \{ animation: none; \} \}/);
  });

  it("hoists one stylesheet however many reveals render", () => {
    render(
      <>
        <ScrollReveal>a</ScrollReveal>
        <ScrollReveal>b</ScrollReveal>
        <ScrollReveal>c</ScrollReveal>
      </>,
    );
    expect(document.querySelectorAll("style").length).toBe(1);
  });
});
