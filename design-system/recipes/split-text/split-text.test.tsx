import { act, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { segmentText, SplitText } from "./split-text";

// An IntersectionObserver the test drives.
const observers: { cb: IntersectionObserverCallback; el: Element | null; disconnected: boolean }[] = [];
class FakeIO {
  record: (typeof observers)[number];
  constructor(cb: IntersectionObserverCallback) {
    this.record = { cb, el: null, disconnected: false };
    observers.push(this.record);
  }
  observe(el: Element) {
    this.record.el = el;
  }
  unobserve() {}
  disconnect() {
    this.record.disconnected = true;
  }
  takeRecords() {
    return [];
  }
}
function intersect(isIntersecting: boolean) {
  act(() => {
    for (const o of observers) if (!o.disconnected) o.cb([{ isIntersecting, target: o.el } as IntersectionObserverEntry], o as unknown as IntersectionObserver);
  });
}
const realIO = globalThis.IntersectionObserver;
beforeEach(() => {
  observers.length = 0;
  globalThis.IntersectionObserver = FakeIO as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  globalThis.IntersectionObserver = realIO;
  delete document.documentElement.dataset.motion;
});

const words = (text: string, locale: string) => segmentText(text, { locale }).filter((s) => !s.space).map((s) => s.text);

describe("segmentText", () => {
  it("cuts Korean into 어절: particles and punctuation stay with their word", () => {
    expect(words("디자인 시스템을, 처음부터 한국어로!", "ko")).toEqual(["디자인", "시스템을,", "처음부터", "한국어로!"]);
  });

  it("cuts English into words with their punctuation and apostrophes", () => {
    expect(words("Built to be read, not skimmed. Don’t stop.", "en")).toEqual(["Built", "to", "be", "read,", "not", "skimmed.", "Don’t", "stop."]);
  });

  it("keeps the whitespace between words, so joining the segments gives the text back", () => {
    const text = "모든 색은  토큰에서\n나온다.";
    expect(segmentText(text, { locale: "ko" }).map((s) => s.text).join("")).toBe(text);
  });

  it("by grapheme: Hangul syllables, an emoji with its joiners and a letter with its accent each stay whole", () => {
    const [word] = segmentText("한글👩‍💻é", { by: "grapheme", locale: "ko" });
    expect(word.pieces).toEqual(["한", "글", "👩‍💻", "é"]);
  });

  it("falls back to the browser's language when the locale is not a language tag, instead of throwing", () => {
    expect(words("모든 색은 토큰에서", "[éñ ···]")).toEqual(["모든", "색은", "토큰에서"]);
    expect(segmentText("한글", { by: "grapheme", locale: "not a tag" })[0].pieces).toEqual(["한", "글"]);
  });
});

describe("SplitText", () => {
  it("is read as the sentence: one sr-only original, aria-hidden pieces", () => {
    render(<SplitText as="h2" text="모든 색은 토큰에서 나온다." locale="ko" />);
    expect(screen.getByRole("heading", { level: 2, name: "모든 색은 토큰에서 나온다." })).toBeTruthy();
    const heading = screen.getByRole("heading");
    expect(heading.querySelector(".sr-only")?.textContent).toBe("모든 색은 토큰에서 나온다.");
    const hidden = heading.querySelector('[aria-hidden="true"]')!;
    expect(hidden.querySelectorAll('[data-slot="split-text-piece"]')).toHaveLength(4);
    expect(heading.className).toContain("break-keep");
  });

  it("server HTML is the whole text, visible", () => {
    const html = renderToString(<SplitText text="Built to be read" />);
    expect(html).toContain("Built to be read");
    expect(html).not.toMatch(/opacity:\s*0/);
    expect(html).toContain('data-phase="static"');
  });

  it("leaves text that is in view at first alone, and stops observing", () => {
    render(<SplitText text="Already on screen" />);
    intersect(true);
    expect(screen.getByText("Already on screen", { selector: ".sr-only" }).parentElement!.dataset.phase).toBe("static");
    expect(observers.every((o) => o.disconnected)).toBe(true);
  });

  it("hides text below the fold once, then shows it as it enters", async () => {
    render(<SplitText text="Below the fold" />);
    const el = document.querySelector<HTMLElement>('[data-slot="split-text"]')!;
    intersect(false);
    expect(el.dataset.phase).toBe("hidden");
    await waitFor(() => expect(el.querySelector<HTMLElement>('[data-slot="split-text-piece"]')!.style.opacity).toBe("0"));
    intersect(true);
    expect(el.dataset.phase).toBe("shown");
    expect(observers.every((o) => o.disconnected)).toBe(true);
  });

  it("under reduced motion is whole from the start and never observes", () => {
    render(
      <div data-motion="reduce">
        <SplitText text="Whole under reduced motion" />
      </div>,
    );
    expect(observers).toHaveLength(0);
    expect(document.querySelector<HTMLElement>('[data-slot="split-text"]')!.dataset.phase).toBe("static");
  });

  it("goes back to whole text if motion becomes reduced while it waits hidden", async () => {
    render(<SplitText text="Waiting below" />);
    const el = document.querySelector<HTMLElement>('[data-slot="split-text"]')!;
    intersect(false);
    expect(el.dataset.phase).toBe("hidden");
    await act(async () => {
      document.documentElement.dataset.motion = "reduce";
    });
    expect(el.dataset.phase).toBe("static");
  });

  it("stops observing when unmounted", () => {
    const { unmount } = render(<SplitText text="Gone" />);
    unmount();
    expect(observers.every((o) => o.disconnected)).toBe(true);
  });
});
