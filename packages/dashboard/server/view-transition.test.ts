import { setLocale } from "@ptry/core";
import { beforeEach, describe, expect, it } from "vitest";
import { type TransitionContext, transitionFindings, type TransitionRecord } from "./view-transition.js";

beforeEach(() => setLocale("en"));

const animation = (pseudo: string, over: Partial<TransitionRecord["animations"][number]> = {}) => ({ pseudo, name: "fade", endMs: 200, moves: false, ...over });
const record = (over: Partial<TransitionRecord> = {}): TransitionRecord => ({ ready: true, done: true, error: null, animations: [animation("::view-transition-old(root)", { endMs: 150 }), animation("::view-transition-new(root)", { moves: true })], ...over });
const fine: TransitionContext = { reduced: false, slowMs: 300, focus: null };
const messages = (records: TransitionRecord[], context: Partial<TransitionContext> = {}) => transitionFindings(records, { ...fine, ...context }).map((f) => [f.severity, f.message, ...(f.nodes ? [f.nodes] : [])]);

describe("transitionFindings", () => {
  it("has nothing to say about a page that started no transition, or one that ran as it should", () => {
    expect(transitionFindings([], { ...fine, focus: "body" })).toEqual([]);
    expect(transitionFindings([record()], fine)).toEqual([]);
    expect(transitionFindings([record()], fine).every((f) => f.kind === "view-transition")).toBe(true);
  });

  it("reports movement under reduced motion, and leaves a cross-fade alone", () => {
    expect(messages([record()], { reduced: true })).toEqual([["error", "under reduced motion a view transition still moves or resizes what it shows; only a cross-fade is left then", ["::view-transition-new(root)"]]]);
    expect(messages([record({ animations: [animation("::view-transition-old(root)"), animation("::view-transition-new(root)")] })], { reduced: true })).toEqual([]);
    // Movement that takes no time is not seen.
    expect(messages([record({ animations: [animation("::view-transition-group(card)", { moves: true, endMs: 0 })] })], { reduced: true })).toEqual([]);
  });

  it("reports focus left on the body, or on something that cannot be seen", () => {
    expect(messages([record()], { focus: "body" })).toEqual([["error", "after the view transition focus is on <body>: move it to the new page's heading, or a keyboard user starts again from the top"]]);
    expect(messages([record()], { focus: "covered by header" })).toEqual([["error", "after the view transition the focused element cannot be seen (covered by header)"]]);
  });

  it("reports a transition that does not end, and does not judge focus until it has", () => {
    expect(messages([record({ done: false })], { focus: "body" })).toEqual([["error", "a view transition was still running after 5 s: its pseudo-elements stay over the page and take every click"]]);
  });

  it("reports a transition the browser refused, once, and not one the page skipped", () => {
    const clash = { name: "InvalidStateError", message: "Transition was aborted because of invalid state" };
    expect(messages([record({ ready: false, error: clash, animations: [] }), record({ ready: false, error: clash, animations: [] })])).toEqual([
      ["error", "the browser did not run a view transition (InvalidStateError: Transition was aborted because of invalid state)"],
    ]);
    expect(messages([record({ ready: false, error: { name: "AbortError", message: "Transition was skipped" }, animations: [] })])).toEqual([]);
  });

  it("warns about one longer than duration-slow and 100 ms, by its animations' own timing", () => {
    const slow = record({ animations: [animation("::view-transition-old(root)", { endMs: 150 }), animation("::view-transition-new(root)", { endMs: 600 })] });
    expect(messages([slow])).toEqual([["warn", "a view transition runs 600 ms; duration-slow is 300 ms, and 100 ms over it is the most a page change should take", ["::view-transition-new(root)"]]]);
    expect(messages([record({ animations: [animation("::view-transition-new(root)", { endMs: 400 })] })])).toEqual([]);
    // The page's own token decides, as it resolves there.
    expect(messages([slow], { slowMs: 500 })).toEqual([]);
  });

  it("speaks Korean", () => {
    setLocale("ko");
    expect(messages([record()], { reduced: true, focus: "body" }).map((m) => m[1])).toEqual([
      "모션 줄이기에서도 뷰 전환이 화면을 움직이거나 크기를 바꾼다. 이때는 크로스페이드만 남아야 한다",
      "뷰 전환 뒤 포커스가 <body>에 있다: 새 페이지의 제목으로 옮긴다. 그대로면 키보드 사용자는 맨 위에서 다시 시작한다",
    ]);
  });
});
