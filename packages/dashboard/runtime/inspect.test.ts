import { describe, expect, it } from "vitest";
// @ts-expect-error plain browser module without types
import { isTop, usageOf } from "./inspect.js";

type Fiber = { name: string; memoizedProps: Record<string, unknown> | null; return: Fiber | null };

/** Build a return-chain from outermost to innermost; `src` tags a fiber as a usage. */
function chain(...specs: [name: string, src?: string][]): Fiber[] {
  const out: Fiber[] = [];
  for (const [name, src] of specs) out.push({ name, memoizedProps: src ? { "data-pottery-src": src } : {}, return: out[out.length - 1] ?? null });
  return out;
}

describe("inspect runtime: usage resolution", () => {
  it("skips untagged fibers between parts that carry the same tag", () => {
    // AccordionContent passes its props through a provider into Base UI's panel and the DOM node.
    const f = chain(["Root", "a.tsx:1:1"], ["AccordionContent", "a.tsx:9:7"], ["Provider"], ["Memo"], ["Panel", "a.tsx:9:7"], ["div", "a.tsx:9:7"], ["text"]);
    const usage = usageOf(f[f.length - 1]);
    expect(usage.name).toBe("AccordionContent");
    expect(usage.memoizedProps["data-pottery-src"]).toBe("a.tsx:9:7");
    expect(isTop(f[1])).toBe(true);
    expect(isTop(f[4])).toBe(false);
  });

  it("stops at a different tag and returns null outside any usage", () => {
    const f = chain(["Card", "p.tsx:3:5"], ["Wrapper"], ["Button", "p.tsx:4:7"], ["button", "p.tsx:4:7"]);
    expect(usageOf(f[3]).name).toBe("Button");
    expect(usageOf(f[1]).name).toBe("Card");
    expect(usageOf(chain(["App"], ["div"])[1])).toBeNull();
  });
});
